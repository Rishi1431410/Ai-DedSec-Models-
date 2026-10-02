import { NextRequest } from 'next/server';
import { ModelRouter } from '@/lib/providers/router';
import { db } from '@/lib/storage';
import { ToolCall, ToolResult } from '@/lib/types';
import { extractAndSaveMemories } from '@/lib/memory/persistent-memory';
import { getAuthenticatedUserFromRequest } from '@/lib/auth/auth-service';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);
    const body = await req.json();
    const {
      conversationId,
      messages = [],
      modelId,
      providerId,
      isLocalOnly = false,
      securityScope,
      temperature,
      topP,
      topK,
      repeatPenalty,
      contextLimit,
      systemPromptPreset,
      tuningMode,
      toolsEnabled = [],
      webSearch = false,
      thinkMode,
      researchMode,
      skills = [],
      plugins = [],
      systemMode = 'single',
      battleModelAId,
      battleModelBId,
      higherIntelligence = true
    } = body;

    if (!conversationId) {
      return new Response(JSON.stringify({ error: 'conversationId is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Persist last user message if provided
    const lastUserMsg = messages[messages.length - 1];
    if (lastUserMsg && lastUserMsg.role === 'user') {
      db.addMessage({
        conversationId,
        role: 'user',
        content: lastUserMsg.content,
        images: lastUserMsg.images || body.images
      });
    }

    // Set up Server-Sent Events (SSE) stream
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let fullAssistantText = '';
        let fullReasoning = '';
        const collectedToolCalls: ToolCall[] = [];
        const collectedToolResults: ToolResult[] = [];
        let collectedSources: any[] = [];
        let collectedSearchQuery = '';
        let collectedThinkingSummary = '';
        const collectedThinkingSteps: any[] = [];
        let collectedFollowUps: string[] = [];
        let inputTokens = 0;
        let outputTokens = 0;
        let latencyMs = 0;
        let finalModelUsed = '';
        let finalProviderUsed = '';
        let collectedSkills: string[] = [];
        let collectedTools: string[] = [];
        let collectedModelIssue: any = undefined;

        try {
          for await (const event of ModelRouter.stream({
            conversationId,
            messages,
            modelId,
            providerId,
            isLocalOnly,
            securityScope,
            temperature,
            topP,
            topK,
            repeatPenalty,
            contextLimit,
            systemPromptPreset,
            tuningMode,
            toolsEnabled: webSearch ? Array.from(new Set([...toolsEnabled, 'web_search'])) : toolsEnabled,
            webSearch,
            thinkMode,
            researchMode,
            skills,
            plugins,
            systemMode,
            battleModelAId,
            battleModelBId,
            higherIntelligence,
            userId: session?.userId,
            userRole: session?.role
          })) {
            if (event.type === 'delta') {
              fullAssistantText += (event.data.text as string) || '';
            } else if (event.type === 'reasoning') {
              fullReasoning += (event.data.text as string) || '';
            } else if (event.type === 'thinking_step') {
              if (event.data.summary) collectedThinkingSummary = event.data.summary;
              if (event.data.step) collectedThinkingSteps.push(event.data.step);
            } else if (event.type === 'search_sources') {
              collectedSources = event.data.sources || [];
              collectedSearchQuery = event.data.query || '';
              if (event.data.followUps) collectedFollowUps = event.data.followUps;
            } else if (event.type === 'tool_call') {
              collectedToolCalls.push(event.data as unknown as ToolCall);
            } else if (event.type === 'tool_result') {
              collectedToolResults.push(event.data as unknown as ToolResult);
            } else if (event.type === 'skills_active') {
              collectedSkills = event.data.skills || [];
              collectedTools = event.data.tools || [];
            } else if (event.type === 'model_issue') {
              collectedModelIssue = event.data;
            } else if (event.type === 'usage') {
              inputTokens = (event.data.inputTokens as number) || 0;
              outputTokens = (event.data.outputTokens as number) || 0;
              latencyMs = (event.data.latencyMs as number) || 0;
            } else if (event.type === 'done') {
              if (event.data.modelDisplayName) finalModelUsed = event.data.modelDisplayName;
              if (event.data.providerName) finalProviderUsed = event.data.providerName;
            }

            const payload = `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;
            controller.enqueue(encoder.encode(payload));
          }

          // Persist the assistant message in local database
          if (fullAssistantText) {
            const allModels = db.getModels();
            const modelRec = allModels.find((m) => m.id === modelId);
            const allProviders = db.getProviders();
            const provRec = allProviders.find((p) => p.id === (providerId || modelRec?.providerId));

            const resolvedModelName = finalModelUsed || (modelRec ? modelRec.displayName : (modelId || 'Active Model'));
            const resolvedProviderName = finalProviderUsed || (modelRec?.providerName || provRec?.name || (modelRec?.isLocal ? 'Local GGUF' : 'Cloud Provider'));

            let battleRecord = undefined;
            if (systemMode === 'battle' || fullAssistantText.includes(':::battle') || fullAssistantText.includes('<<<assistant_a')) {
              const norm = fullAssistantText.replace(/\r\n/g, '\n');
              const matchA = norm.match(/<<<assistant_a(?:\s+title="([^"]*)")?>>>([\s\S]*?)(?:<<<assistant_b|$)/i);
              const matchB = norm.match(/<<<assistant_b(?:\s+title="([^"]*)")?>>>([\s\S]*?)(?::::|$)/i);
              if (matchA || matchB) {
                battleRecord = {
                  modelA: {
                    modelId: battleModelAId || 'model-a',
                    modelName: matchA?.[1] || 'Assistant A',
                    content: (matchA?.[2] || '').replace(/:::$/, '').trim()
                  },
                  modelB: {
                    modelId: battleModelBId || 'model-b',
                    modelName: matchB?.[1] || 'Assistant B',
                    content: (matchB?.[2] || '').replace(/:::$/, '').trim()
                  }
                };
              }
            }

            db.addMessage({
              conversationId,
              role: 'assistant',
              content: fullAssistantText,
              reasoning: fullReasoning || undefined,
              toolCalls: collectedToolCalls.length > 0 ? collectedToolCalls : undefined,
              toolResults: collectedToolResults.length > 0 ? collectedToolResults : undefined,
              modelUsed: resolvedModelName,
              providerUsed: resolvedProviderName,
              inputTokens,
              outputTokens,
              latencyMs,
              sources: collectedSources.length > 0 ? collectedSources : undefined,
              searchQuery: collectedSearchQuery || undefined,
              thinkingSummary: collectedThinkingSummary || undefined,
              thinkingSteps: collectedThinkingSteps.length > 0 ? collectedThinkingSteps : undefined,
              followUps: collectedFollowUps.length > 0 ? collectedFollowUps : undefined,
              mode: systemMode,
              battle: battleRecord,
              skillsUsed: collectedSkills.length > 0 ? collectedSkills : undefined,
              toolsUsed: collectedTools.length > 0 ? collectedTools : undefined,
              modelIssue: collectedModelIssue
            });

            // Persist conversation active system mode & battle models
            db.updateConversation(conversationId, {
              systemMode,
              activeModelId: modelId,
              battleModelAId: systemMode === 'battle' ? (battleModelAId || battleRecord?.modelA?.modelId) : undefined,
              battleModelBId: systemMode === 'battle' ? (battleModelBId || battleRecord?.modelB?.modelId) : undefined
            });

            // Auto-extract and persist salient user facts & preferences across models
            extractAndSaveMemories({
              userMessage: lastUserMsg?.content || '',
              assistantResponse: fullAssistantText,
              conversationId,
              modelName: resolvedModelName
            }).catch(() => {});
          }
        } catch (err: unknown) {
          const errorMessage = err instanceof Error ? err.message : 'Unknown streaming error';
          const errorPayload = `event: error\ndata: ${JSON.stringify({ message: errorMessage })}\n\n`;
          controller.enqueue(encoder.encode(errorPayload));
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no'
      }
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid request';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
