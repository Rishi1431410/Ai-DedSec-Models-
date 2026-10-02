/**
 * DEDSEC AI Runtime: Multi-Step Agent Execution Loop
 *
 * Implements the core autonomous agent loop:
 * 1. Task State & Continuity Resolution (handles "continue", "fix that", "do next step")
 * 2. Model Handoff detection (preserves state across model switches)
 * 3. Dynamic Skill Retrieval & Compilation (indexes 1,900+ skills -> top 3-7 active bundle)
 * 4. Tool Discovery & Permission Check (workspace files, terminal, sandbox, search, git, recall)
 * 5. Budget-Aware Context Compilation
 * 6. Multi-Step Execution Loop (Model -> Tool Call -> Execute Real Tool -> Tool Result -> Next Step -> Final Synthesis)
 * 7. Verification & Task Progress Snapshot persistence
 */

import { db } from '../storage';
import { decryptSecret } from '../crypto';
import {
  SSEEvent,
  SecurityScope,
  ModelRecord,
  Provider,
  ToolResult,
  ToolCall,
  TaskState,
  AgentRun,
  ArtifactRecord
} from '../types';
import { toolRegistry } from '../tools/registry';
import { retrieveRelevantSkills } from '../skills/orchestrator';
import { compileSkillsBundle } from '../skills/compiler';
import {
  getOrCreateTaskState,
  resolveTaskContinuation,
  extractTaskProgress,
  buildModelHandoffPackage
} from './task-state';
import { compileAgentContext } from './context-compiler';
import { OpenAICompatibleAdapter } from '../providers/openai';
import { OllamaAdapter } from '../providers/ollama';
import { estimateTokens, calculateCost } from '../tokens';
import { evaluateSecurityPolicy } from '../security/policy';

export interface AgentLoopOptions {
  conversationId: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
    images?: string[];
    modelUsed?: string;
    providerUsed?: string;
    toolCalls?: ToolCall[];
    toolResults?: ToolResult[];
  }>;
  modelId: string;
  providerId?: string;
  isLocalOnly?: boolean;
  securityScope?: SecurityScope;
  temperature?: number;
  topP?: number;
  contextLimit?: number;
  systemPromptPreset?: string;
  tuningMode?: string;
  toolsEnabled?: string[];
  skills?: string[];
  thinkMode?: boolean;
  researchMode?: boolean;
  webSearch?: boolean;
  targetModelRecord: ModelRecord;
  targetProvider: Provider;
  userId?: string;
  userRole?: string;
}

/**
 * Parses all tool call patterns from assistant text streams.
 * Supports multiple consecutive tool calls, JSON blocks, and markdown tool blocks.
 */
function extractAllToolCallsFromText(text: string): Array<{ toolName: string; args: Record<string, unknown>; rawBlock: string }> {
  const results: Array<{ toolName: string; args: Record<string, unknown>; rawBlock: string }> = [];

  // Pattern 1: All :::tool_call { ... } :::
  const colonRegex = /:::tool_call\s*(\{[\s\S]*?\})\s*:::/gi;
  let match: RegExpExecArray | null;
  while ((match = colonRegex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      const name = parsed.tool || parsed.name || parsed.action;
      if (name) {
        results.push({
          toolName: String(name).trim(),
          args: parsed.args || parsed.parameters || {},
          rawBlock: match[0]
        });
      }
    } catch {}
  }
  if (results.length > 0) return results;

  // Pattern 2: All ```tool \n { ... } \n ``` or ```action
  const mdRegex = /```(?:tool|action)\s*\n(\{[\s\S]*?\})\s*\n```/gi;
  while ((match = mdRegex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      const name = parsed.tool || parsed.name || parsed.action;
      if (name) {
        results.push({
          toolName: String(name).trim(),
          args: parsed.args || parsed.parameters || {},
          rawBlock: match[0]
        });
      }
    } catch {}
  }
  if (results.length > 0) return results;

  // Pattern 3: All <tool_call> { ... } </tool_call>
  const xmlRegex = /<tool_call>\s*(\{[\s\S]*?\})\s*<\/tool_call>/gi;
  while ((match = xmlRegex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      const name = parsed.tool || parsed.name || parsed.action;
      if (name) {
        results.push({
          toolName: String(name).trim(),
          args: parsed.args || parsed.parameters || {},
          rawBlock: match[0]
        });
      }
    } catch {}
  }
  if (results.length > 0) return results;

  // Pattern 4: Standalone JSON with "tool" and "args"
  const matchStandalone = text.match(/\{[\s\r\n]*"(?:tool|action|name)"[\s\r\n]*:[\s\S]*?\}/);
  if (matchStandalone) {
    try {
      const parsed = JSON.parse(matchStandalone[0]);
      const name = parsed.tool || parsed.name || parsed.action;
      if (name) {
        results.push({
          toolName: String(name).trim(),
          args: parsed.args || parsed.parameters || {},
          rawBlock: matchStandalone[0]
        });
      }
    } catch {}
  }

  return results;
}

export async function* runAgentLoop(options: AgentLoopOptions): AsyncGenerator<SSEEvent> {
  const startTime = Date.now();
  const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const lastUserMessage = options.messages.filter((m) => m.role === 'user').pop()?.content || '';

  // 1. Create durable AgentRun record in database
  const agentRun: AgentRun = {
    id: runId,
    conversationId: options.conversationId,
    selectedModelId: options.modelId,
    resolvedModelId: options.targetModelRecord.id,
    selectedMode: options.modelId.includes('auto') ? 'auto' : 'manual',
    provider: options.targetProvider.name,
    status: 'running',
    attemptNumber: 1,
    startedAt: new Date().toISOString()
  };
  db.addRun(agentRun);

  // 2. Load or initialize canonical TaskState
  let taskState = getOrCreateTaskState(options.conversationId, lastUserMessage);

  // 3. Model Handoff Check (Seamless transfer if model changed)
  let handoffPackage = undefined;
  if (taskState.preferredModel && taskState.preferredModel !== options.targetModelRecord.id) {
    handoffPackage = buildModelHandoffPackage(
      taskState,
      taskState.preferredModel,
      options.targetModelRecord.displayName || options.targetModelRecord.id,
      'User or auto model switch'
    );
    yield {
      type: 'status',
      data: {
        state: 'model_handoff',
        detail: `Transferred task continuity: [${taskState.objective.slice(0, 32)}...] → ${options.targetModelRecord.displayName}`
      }
    };
  }

  // 4. Resolve Task Continuation ("continue", "do next part", etc.)
  const continuation = resolveTaskContinuation(lastUserMessage, taskState);
  if (continuation.isContinuation) {
    yield {
      type: 'status',
      data: {
        state: 'task_continuation',
        detail: `Continuing active task: "${continuation.effectiveGoal}"`
      }
    };
  }

  // 5. Dynamic Skill Retrieval & Compilation (1,900+ skills -> top 3-5)
  yield {
    type: 'status',
    data: { state: 'searching_skills', detail: 'Searching skill catalog for specialized engineering SOPs...' }
  };
  const matchedSkills = retrieveRelevantSkills({
    prompt: continuation.isContinuation ? `${taskState.objective} ${continuation.effectiveGoal}` : lastUserMessage,
    taskState,
    maxSkills: 4,
    explicitSkillIds: options.skills
  });

  let skillBundlePrompt = '';
  if (matchedSkills.length > 0) {
    skillBundlePrompt = compileSkillsBundle(matchedSkills);
    taskState.activeSkills = matchedSkills.map((m) => m.skill.name);
    yield {
      type: 'status',
      data: {
        state: 'skills_loaded',
        detail: `Loaded ${matchedSkills.length} domain skill(s): ${matchedSkills.map((m) => m.skill.name).join(', ')}`
      }
    };
  }

  // 6. Active Tool Discovery & Schemas
  const activeTools = toolRegistry.getActiveTools({
    enabledToolIds: options.toolsEnabled
  });
  taskState.activeTools = activeTools.map((t) => t.name);

  yield {
    type: 'status',
    data: {
      state: 'loading_tools',
      detail: `Active tools: ${activeTools.map((t) => t.name).join(', ')}`
    }
  };

  // Emit Active Skills & Tools for UI Presentation
  yield {
    type: 'skills_active',
    data: {
      skills: matchedSkills.map((m) => m.skill.name),
      tools: activeTools.map((t) => t.name)
    }
  };

  // 7. Context Compilation
  const compiled = compileAgentContext({
    targetModel: options.targetModelRecord,
    conversationId: options.conversationId,
    rawMessages: options.messages,
    taskState,
    skillBundlePrompt,
    skillsCount: matchedSkills.length,
    handoffPackage,
    systemPromptPreset: options.systemPromptPreset,
    tuningMode: options.tuningMode,
    continuationDirective: continuation.continuationDirective
  });

  // Append Tool Calling instructions so models know how to invoke real tools
  const toolDefinitionsText = activeTools.map((t) => {
    return `- ${t.name}: ${t.description}\n  Parameters: ${JSON.stringify(t.inputSchema)}`;
  }).join('\n');

  const toolInstructionPrompt = activeTools.length > 0
    ? `\n\n[AVAILABLE REAL-TIME TOOLS]\nYou have access to the following operational tools:\n${toolDefinitionsText}\n\nTo execute a tool, output an action block:\n:::tool_call {"tool": "<tool_name>", "args": {<parameters>}}:::\nAfter the tool executes, the result will be returned to you to verify and complete the response.`
    : '';

  const finalSystemPrompt = compiled.systemPrompt + toolInstructionPrompt;
  const workingMessages: Array<{ role: string; content: string; images?: string[] }> = [
    { role: 'system', content: finalSystemPrompt },
    ...compiled.messages
  ];

  // 7.5 Real-Time Web Grounding Check
  const isSearchQuery = Boolean(options.webSearch) ||
    Boolean(options.researchMode) ||
    /search\s+(the\s+)?web\s+for|latest\s+news\s+on|current\s+weather|current\s+stock/i.test(lastUserMessage);

  if (isSearchQuery && activeTools.some((t) => t.name === 'web_search')) {
    const cleanQuery = lastUserMessage
      .replace(/^\[Attachment:\s*[^\]]+\]\s*/gi, '')
      .replace(/\b(search\s+the\s+web\s+for|search\s+web\s+for|search\s+for|search\s+latest\s+news\s+for|search|google\s+for|google|latest)\b/gi, '')
      .trim() || lastUserMessage;

    yield {
      type: 'status',
      data: { state: 'searching', detail: `Retrieving live web intelligence for "${cleanQuery.slice(0, 36)}"...` }
    };

    const searchCallId = `tc-web-${Date.now()}`;
    yield {
      type: 'tool_start',
      data: { toolCallId: searchCallId, toolName: 'web_search', input: { query: cleanQuery } }
    };

    const searchResult = await toolRegistry.execute('web_search', { query: cleanQuery }, {
      conversationId: options.conversationId,
      runId
    });

    yield { type: 'tool_result', data: searchResult };

    if (searchResult.sources && (searchResult.sources as any).length > 0) {
      yield {
        type: 'search_sources',
        data: { query: cleanQuery, sources: searchResult.sources as any, followUps: searchResult.followUps }
      };
    }

    workingMessages.push({
      role: 'user',
      content: `[VERIFIED LIVE WEB SEARCH RESULTS for "${cleanQuery}"]\n${searchResult.stdout || 'No live results'}\nUse these verified sources to ground your answer with accurate facts and citations.`
    });
  }

  // 8. Multi-Step Execution Loop
  let step = 0;
  const MAX_STEPS = 4;
  let fullAssistantText = '';
  let fullReasoning = '';
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let isComplete = false;

  let apiKey: string | undefined = undefined;
  if (options.userId) {
    apiKey = db.getUserCustomApiKey(options.userId, options.targetProvider.id);
  }
  if (!apiKey && (options.userRole === 'admin' || !options.userId)) {
    const rawProvider = db.getRawProvider(options.targetProvider.id);
    apiKey = rawProvider?.apiKeyEnc ? decryptSecret(rawProvider.apiKeyEnc) : undefined;
  }

  if (!apiKey && !options.targetProvider.isLocal && options.targetProvider.type !== 'ollama') {
    yield {
      type: 'status',
      data: {
        state: 'missing_key',
        detail: `⚠️ Personal API Key Required for ${options.targetProvider.name}`
      }
    };
    yield {
      type: 'delta',
      data: {
        text: `### 🔑 Personal API Key Required\n\nYou haven't configured an API key for **${options.targetProvider.name}** in your account yet.\n\nTo chat with this model, open **Settings** (gear icon) ➔ **AI Brain & Cloud Providers** and enter your personal API key.`
      }
    };
    yield {
      type: 'done',
      data: { messageId: `msg-no-key-${Date.now()}`, finishReason: 'missing_key' }
    };
    return;
  }

  if (options.isLocalOnly && !options.targetProvider.isLocal && options.targetProvider.type !== 'ollama') {
    yield {
      type: 'status',
      data: {
        state: 'offline_notice',
        detail: '⚡ Air-Gapped Mode: No local offline model is currently online'
      }
    };
    yield {
      type: 'delta',
      data: {
        text: `### ⚡ Air-Gapped Offline Mode\n\nYou are operating in offline-only mode, but no local GGUF / Ollama runtime is currently online on this machine.\n\nTo run 100% offline:\n1. Start **Ollama** (\`ollama serve\`) or place a \`.gguf\` model in \`./models_store\`\n2. Toggle **Hybrid Sync** in the top bar to connect to cloud models.`
      }
    };
    yield {
      type: 'done',
      data: { messageId: `msg-offline-${Date.now()}`, finishReason: 'offline_no_local_model' }
    };
    return;
  }

  const adapter = options.targetProvider.type === 'ollama'
    ? new OllamaAdapter(options.targetProvider.baseUrl || 'http://127.0.0.1:11434')
    : new OpenAICompatibleAdapter(options.targetProvider.baseUrl, apiKey);

  while (!isComplete && step < MAX_STEPS) {
    step++;
    let currentStepText = '';
    let currentStepReasoning = '';

    yield {
      type: 'status',
      data: {
        state: 'generating',
        detail: step === 1
          ? `Streaming from ${options.targetProvider.name} (${options.targetModelRecord.displayName})...`
          : `Synthesizing tool results (step ${step}/${MAX_STEPS})...`
      }
    };

    let stepHasToolCalls = false;

    try {
      for await (const chunk of adapter.streamChat({
        model: options.targetModelRecord.name || options.targetModelRecord.id,
        messages: workingMessages,
        temperature: options.temperature,
        topP: options.topP,
        maxTokens: options.contextLimit || 4096
      })) {
        if ('reasoning' in chunk && chunk.reasoning) {
          const rText = String(chunk.reasoning);
          currentStepReasoning += rText;
          fullReasoning += rText;
          yield { type: 'reasoning', data: { text: rText } };
        }
        if (chunk.delta) {
          currentStepText += chunk.delta;
          // Only emit delta if we are not inside or starting a raw tool call block
          const hasToolCallMarker = /:::+tool|<tool_call>|```(?:tool|action)/i.test(currentStepText);
          if (!hasToolCallMarker) {
            yield { type: 'delta', data: { text: chunk.delta } };
          }
        }
      }
    } catch (streamErr: unknown) {
      const msg = streamErr instanceof Error ? streamErr.message : String(streamErr);
      console.warn(`Primary model stream error (${options.targetModelRecord.id} / ${options.targetProvider.name}):`, msg);

      // If user explicitly chose this model, report the issue directly instead of silently chatting with a different provider
      const isExplicitSelection = options.targetModelRecord.id !== 'auto' && options.targetModelRecord.id !== 'auto-agent';
      if (isExplicitSelection) {
        const isLightning = options.targetProvider.id === 'prov-lightning';
        const studioHelp = isLightning
          ? `\n\n⚡ **Your Lightning AI Studio ('DedSec Ai') appears to be sleeping or starting up.**\n1. Open your studio: https://lightning.ai/rishi143y/default-project/studios/dedsec-ai/code\n2. Run \`bash ~/lightning_model_server.sh\` in the studio terminal\n3. Click "⚡ Wake Studio" in Settings once ready.`
          : '';
        yield {
          type: 'error',
          data: {
            message: `Could not reach ${options.targetModelRecord.displayName || options.targetModelRecord.id} (${options.targetProvider.name}): ${msg}${studioHelp}`
          }
        };
        break;
      }

      // Automated Multi-Model Failover only for auto/router mode
      const userModels = options.userRole === 'admin'
        ? db.getModels()
        : db.getModels().filter((m) => m.userId === options.userId || m.isLocal);
      const allProviders = db.getProviders();

      // Find alternative candidates with valid keys
      const fallbackCandidates: Array<{ model: ModelRecord; provider: Provider; apiKey?: string }> = [];

      for (const m of userModels) {
        if (m.id === options.targetModelRecord.id || m.id === 'auto-agent' || m.id === 'auto') continue;
        const prov = allProviders.find((p) => p.id === m.providerId);
        if (!prov || !prov.isEnabled) continue;

        let key: string | undefined = undefined;
        if (options.userId) {
          key = db.getUserCustomApiKey(options.userId, prov.id);
        }
        if (!key && (options.userRole === 'admin' || !options.userId)) {
          const raw = db.getRawProvider(prov.id);
          key = raw?.apiKeyEnc ? decryptSecret(raw.apiKeyEnc) : undefined;
        }

        if (prov.isLocal || prov.type === 'ollama' || key) {
          fallbackCandidates.push({ model: m, provider: prov, apiKey: key });
        }
      }

      // Rank fallback candidates: if auth error, switch to a DIFFERENT provider immediately; otherwise prefer same provider
      const isAuthError = /401|unauthorized|invalid api key|forbidden/i.test(msg);
      fallbackCandidates.sort((a, b) => {
        const aSame = a.provider.id === options.targetProvider.id ? (isAuthError ? -10 : 5) : 0;
        const bSame = b.provider.id === options.targetProvider.id ? (isAuthError ? -10 : 5) : 0;
        const aScore = (/llama-3\.3|qwen2\.5|mixtral|deepseek|gpt-4o|claude|gemini/i.test(a.model.name || a.model.id) ? 3 : 0) + aSame;
        const bScore = (/llama-3\.3|qwen2\.5|mixtral|deepseek|gpt-4o|claude|gemini/i.test(b.model.name || b.model.id) ? 3 : 0) + bSame;
        return bScore - aScore;
      });

      let failoverSuccess = false;
      for (const candidate of fallbackCandidates.slice(0, 4)) {
        yield {
          type: 'status',
          data: {
            state: 'model_fallback',
            detail: `⚡ Auto Failover: ${options.targetModelRecord.displayName || options.targetModelRecord.id} error (${msg.slice(0, 40)}...). Seamlessly switching to ${candidate.model.displayName || candidate.model.id} (${candidate.provider.name})...`
          }
        };

        try {
          const fbAdapter = new OpenAICompatibleAdapter(candidate.provider.baseUrl, candidate.apiKey);
          currentStepText = '';
          for await (const chunk of fbAdapter.streamChat({
            model: candidate.model.name || candidate.model.id,
            messages: workingMessages,
            temperature: options.temperature,
            topP: options.topP,
            maxTokens: options.contextLimit || 4096
          })) {
            if (chunk.reasoning) {
              currentStepReasoning += chunk.reasoning;
              fullReasoning += chunk.reasoning;
              yield { type: 'reasoning', data: { text: chunk.reasoning } };
            }
            if (chunk.delta) {
              currentStepText += chunk.delta;
              if (!currentStepText.includes(':::tool_call') && !currentStepText.includes('<tool_call>')) {
                yield { type: 'delta', data: { text: chunk.delta } };
              }
            }
          }
          if (currentStepText.length > 0) {
            failoverSuccess = true;
            options.targetModelRecord = candidate.model;
            options.targetProvider = candidate.provider;
            break;
          }
        } catch (fbErr: any) {
          console.warn(`Failover candidate ${candidate.model.id} failed, trying next candidate:`, fbErr?.message || fbErr);
        }
      }

      if (!failoverSuccess && currentStepText.length === 0) {
        yield { type: 'error', data: { message: `Inference failed on all available models: ${msg}` } };
        break;
      }
    }

    // Check if the model emitted any tool call action blocks
    const proposedTools = extractAllToolCallsFromText(currentStepText);

    if (proposedTools.length > 0) {
      stepHasToolCalls = true;
      for (const tool of proposedTools) {
        // Find matching active tool
        const activeTool = activeTools.find((t) => t.name.toLowerCase() === tool.toolName.toLowerCase());
        if (!activeTool) continue;

        const toolCallId = `tc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const toolCall: ToolCall = {
          id: toolCallId,
          tool: activeTool.name,
          args: tool.args
        };

        yield {
          type: 'tool_start',
          data: { toolCallId, toolName: activeTool.name, input: tool.args }
        };

        yield {
          type: 'status',
          data: { state: 'executing_tool', detail: `Executing ${activeTool.name}...` }
        };

        // Execute real tool
        const toolResult = await toolRegistry.execute(activeTool.name, tool.args, {
          conversationId: options.conversationId,
          runId
        });

        yield { type: 'tool_result', data: toolResult };

        if (toolResult.isArtifact && toolResult.artifactData) {
          const art = toolResult.artifactData as Record<string, any>;
          const contentStr = String(art.content || '');
          const artifactRecord = db.addArtifact({
            conversationId: options.conversationId,
            runId,
            name: String(art.name || 'tool-output'),
            type: (art.type as any) || 'data',
            content: contentStr,
            summary: String(art.summary || 'Artifact output'),
            sizeBytes: contentStr.length,
            metadata: art.metadata
          });
          yield { type: 'artifact', data: artifactRecord };
        }

        taskState.importantToolResults.push({
          toolName: activeTool.name,
          summary: toolResult.stdout ? toolResult.stdout.slice(0, 140) : (toolResult.stderr || 'Executed'),
          timestamp: new Date().toISOString()
        });

        // Feed tool result back to workingMessages
        workingMessages.push({
          role: 'user',
          content: `[TOOL RESULT for ${activeTool.name}]\n${toolResult.stdout || toolResult.stderr || 'Success'}\nUse this verified information to provide a thorough, complete, and direct explanation to the user.`
        });
      }

      // Clean raw tool call blocks from currentStepText so it doesn't get saved as junk text
      const cleanStepText = currentStepText
        .replace(/:::+tool(?:_call)?[\s\S]*?(?::::+|$)/gi, '')
        .replace(/<tool_call>[\s\S]*?<\/tool_call>/gi, '')
        .replace(/:::+tool[\s\S]*?(?::::+|$)/gi, '')
        .replace(/::+tool\b[^\n]*/gi, '')
        .trim();

      if (cleanStepText) {
        fullAssistantText += (fullAssistantText ? '\n' : '') + cleanStepText;
      }
    } else {
      // Clean and accumulate step text
      const cleanStepText = currentStepText
        .replace(/:::+tool(?:_call)?[\s\S]*?(?::::+|$)/gi, '')
        .replace(/<tool_call>[\s\S]*?<\/tool_call>/gi, '')
        .replace(/:::+tool[\s\S]*?(?::::+|$)/gi, '')
        .replace(/::+tool\b[^\n]*/gi, '')
        .trim();

      if (cleanStepText) {
        fullAssistantText += (fullAssistantText ? '\n' : '') + cleanStepText;
      }

      // Check if the model failed to output anything useful or output broken tool tokens
      const isBrokenToolOutput = /:::+tool|<tool_call>/i.test(currentStepText) && proposedTools.length === 0;
      if (isBrokenToolOutput || !cleanStepText) {
        yield {
          type: 'model_issue',
          data: {
            modelId: options.targetModelRecord.id,
            modelName: options.targetModelRecord.displayName || options.targetModelRecord.name,
            issueType: 'malformed_output',
            suggestedModelId: 'gemini-2.5-flash',
            suggestedModelName: 'Gemini 2.5 Flash',
            message: `Model [${options.targetModelRecord.displayName || options.targetModelRecord.name}] emitted incomplete or malformed tool call tokens without answering. Recommended: Switch model or use Auto-Router.`
          }
        };

        // Automated recovery synthesis using working model
        const userModels = options.userRole === 'admin' ? db.getModels() : db.getModels().filter((m) => m.userId === options.userId || m.isLocal);
        const allProviders = db.getProviders();
        const backupCandidate = userModels.find(
          (m) => m.id !== options.targetModelRecord.id && m.isAvailable && (m.providerId === 'prov-gemini' || m.providerId === 'prov-openrouter' || m.providerId === 'prov-groq')
        );
        if (backupCandidate) {
          const backupProv = allProviders.find((p) => p.id === backupCandidate.providerId);
          let backupKey: string | undefined = undefined;
          if (options.userId && backupProv) backupKey = db.getUserCustomApiKey(options.userId, backupProv.id);
          if (!backupKey && backupProv) {
            const raw = db.getRawProvider(backupProv.id);
            backupKey = raw?.apiKeyEnc ? decryptSecret(raw.apiKeyEnc) : undefined;
          }
          if (backupProv && backupKey) {
            try {
              yield {
                type: 'status',
                data: {
                  state: 'auto_recovery',
                  detail: `⚡ Auto-Recovery: Generating clean answer via ${backupCandidate.displayName} (${backupProv.name})...`
                }
              };
              const recAdapter = new OpenAICompatibleAdapter(backupProv.baseUrl, backupKey);
              let recText = '';
              for await (const chunk of recAdapter.streamChat({
                model: backupCandidate.name || backupCandidate.id,
                messages: workingMessages,
                temperature: options.temperature,
                maxTokens: options.contextLimit || 4096
              })) {
                if (chunk.delta) {
                  recText += chunk.delta;
                  yield { type: 'delta', data: { text: chunk.delta } };
                }
              }
              if (recText) {
                fullAssistantText = recText;
              }
            } catch {}
          }
        }
      }

      // If we previously had tool calls and the model just synthesized its answer, or no tools emitted, complete
      isComplete = true;
    }
  }

  // 9. Update Task Progress & Decisions from generated response
  taskState.preferredModel = options.targetModelRecord.id;
  taskState.preferredProvider = options.targetProvider.id;
  taskState = extractTaskProgress(fullAssistantText, taskState);
  db.saveTaskState(taskState);

  // Emit task state update to frontend
  yield {
    type: 'task_update',
    data: taskState
  };

  // 10. Record Token Usage & Complete Run
  const latencyMs = Date.now() - startTime;
  totalInputTokens = estimateTokens(workingMessages.map((m) => m.content).join('\n'));
  totalOutputTokens = estimateTokens(fullAssistantText);
  const cost = calculateCost(options.targetModelRecord.id, totalInputTokens, totalOutputTokens, options.targetProvider.isLocal);

  db.updateRun(runId, {
    status: 'completed',
    tokenUsage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens, totalTokens: totalInputTokens + totalOutputTokens },
    costEstimate: cost,
    latencyMs,
    completedAt: new Date().toISOString()
  });

  yield {
    type: 'usage',
    data: {
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      totalTokens: totalInputTokens + totalOutputTokens,
      latencyMs,
      tokensPerSec: latencyMs > 0 ? Number(((totalOutputTokens / latencyMs) * 1000).toFixed(1)) : 0,
      cost
    }
  };

  const isAuto = options.modelId.includes('auto');
  const finalDisplayName = isAuto
    ? `⚡ Auto (${options.targetModelRecord.displayName})`
    : options.targetModelRecord.displayName;

  yield {
    type: 'done',
    data: {
      messageId: `msg-${Date.now()}`,
      finishReason: 'stop',
      modelUsed: options.targetModelRecord.id,
      modelDisplayName: finalDisplayName,
      providerUsed: options.targetProvider.id,
      providerName: options.targetProvider.name,
      runId
    }
  };
}
