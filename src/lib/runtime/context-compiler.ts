/**
 * DEDSEC AI Runtime: Context Compiler
 *
 * Compiles provider-neutral context bundles adapted to the target model's context window.
 * Integrates:
 * - System identity & personas
 * - Canonical TaskState (objective, plan, completed work, pending work, decisions)
 * - Model Handoff Package (seamless state transfer when model changes)
 * - Active Skill Bundle (compiled operational SOPs)
 * - Available Tool Schemas
 * - Multi-layer persistent memories
 * - Recency-weighted conversation history with rolling summarization
 */

import { TaskState, ModelHandoffPackage, ModelRecord } from '../types';
import { formatTaskStatePrompt } from './task-state';
import { estimateTokens } from '../tokens';
import { retrieveRelevantMemoriesSync, buildMemoryContextPrompt } from '../memory/persistent-memory';

export interface CompiledContext {
  systemPrompt: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
    images?: string[];
  }>;
  contextManifest: {
    totalEstimatedTokens: number;
    taskStateIncluded: boolean;
    skillsCount: number;
    memoriesCount: number;
    historyTurnsCount: number;
    isModelHandoff: boolean;
  };
}

export function compileAgentContext(params: {
  targetModel: ModelRecord;
  conversationId: string;
  rawMessages: Array<{ role: 'user' | 'assistant' | 'system'; content: string; images?: string[] }>;
  taskState: TaskState;
  skillBundlePrompt?: string;
  skillsCount?: number;
  handoffPackage?: ModelHandoffPackage;
  systemPromptPreset?: string;
  tuningMode?: string;
  continuationDirective?: string;
}): CompiledContext {
  const {
    targetModel,
    conversationId,
    rawMessages,
    taskState,
    skillBundlePrompt = '',
    skillsCount = 0,
    handoffPackage,
    systemPromptPreset,
    tuningMode,
    continuationDirective
  } = params;

  const contextLimit = targetModel.contextLength || 8192;
  const safeBudget = Math.floor(contextLimit * 0.75); // reserve 25% for output generation

  // 1. Identity & Persona
  let baseIdentity = systemPromptPreset?.trim() || `You are DEDSEC AI, a world-class security-hardened agent runtime with advanced systems engineering, reverse-engineering, logic reasoning, and autonomous multi-step execution capabilities. Provide clean, robust, production-ready deliverables.`;
  if (tuningMode && tuningMode !== 'normal') {
    baseIdentity += `\n[Tuning Mode: ${tuningMode.toUpperCase()}] Prioritize high-rigor, verified technical depth and zero boilerplate.`;
  }

  // 2. Canonical Task State Block
  const taskStateBlock = formatTaskStatePrompt(taskState, handoffPackage);

  // 3. Relevant Memories
  const lastUserMsg = [...rawMessages].reverse().find((m) => m.role === 'user');
  const queryText = `${lastUserMsg?.content || ''} ${taskState.objective}`;
  const relevantMemories = retrieveRelevantMemoriesSync(queryText, 4, conversationId);
  const memoryBlock = relevantMemories.length > 0 ? buildMemoryContextPrompt(relevantMemories) : '';

  // 4. Assemble Unified System Prompt
  const systemPromptSections = [
    baseIdentity,
    ``,
    taskStateBlock,
    ``,
    skillBundlePrompt,
    ``,
    memoryBlock,
    ``,
    continuationDirective
  ].filter(Boolean);

  const fullSystemPrompt = systemPromptSections.join('\n\n');
  const systemTokens = estimateTokens(fullSystemPrompt);

  // 5. Assemble History within remaining token budget
  const availableHistoryTokens = Math.max(1000, safeBudget - systemTokens);
  const nonSystemMessages = rawMessages.filter((m) => m.role !== 'system');

  const selectedMessages: Array<{ role: 'user' | 'assistant' | 'system'; content: string; images?: string[] }> = [];
  let currentHistoryTokens = 0;

  // Walk backwards to preserve most recent turns
  const reversed = [...nonSystemMessages].reverse();
  const retained: Array<{ role: 'user' | 'assistant' | 'system'; content: string; images?: string[] }> = [];

  for (const msg of reversed) {
    const tokens = estimateTokens(msg.content) + 4;
    if (currentHistoryTokens + tokens > availableHistoryTokens && retained.length >= 2) {
      // Token ceiling reached; remaining older messages omitted (already captured in TaskState)
      break;
    }
    retained.push(msg);
    currentHistoryTokens += tokens;
  }

  retained.reverse();

  return {
    systemPrompt: fullSystemPrompt,
    messages: retained,
    contextManifest: {
      totalEstimatedTokens: systemTokens + currentHistoryTokens,
      taskStateIncluded: true,
      skillsCount,
      memoriesCount: relevantMemories.length,
      historyTurnsCount: retained.length,
      isModelHandoff: Boolean(handoffPackage)
    }
  };
}
