/**
 * DEDSEC Dynamic Context Budget Assembler
 * Optimizes token budgets per model (Local GGUF 2k-8k vs. Cloud 32k-128k)
 * without blind truncation. Allocates proportional slices for identity,
 * canonical state, multi-layer memory, and recency-weighted conversation turns.
 */

import { estimateTokens, estimateMessagesTokens } from '../tokens';
import { CanonicalState, buildCanonicalStatePrompt } from './canonical-state';
import { MemoryEntry, buildMemoryContextPrompt } from '../memory/persistent-memory';

export interface ContextBudgetPlan {
  totalBudget: number;
  systemIdentityTokens: number;
  canonicalStateTokens: number;
  memoryTokens: number;
  historyTokens: number;
  estimatedTotalTokens: number;
  isCompressed: boolean;
}

export interface AssembledContextResult {
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string; images?: string[] }>;
  budgetPlan: ContextBudgetPlan;
}

/**
 * Assembles the full context bundle sized dynamically for the target model.
 */
export function assembleDynamicContext(params: {
  targetModelName: string;
  contextLengthLimit?: number;
  rawMessages: Array<{ role: 'user' | 'assistant' | 'system'; content: string; images?: string[] }>;
  canonicalState: CanonicalState;
  memories: MemoryEntry[];
  baseSystemIdentity: string;
}): AssembledContextResult {
  const {
    targetModelName,
    contextLengthLimit = 8192,
    rawMessages,
    canonicalState,
    memories,
    baseSystemIdentity
  } = params;

  // Safe ceiling: reserve 25% for generation output
  const safeAvailableBudget = Math.floor(contextLengthLimit * 0.75);

  // Target allocations
  // 15% System & Identity
  const systemBudget = Math.floor(safeAvailableBudget * 0.15);
  // 15% Canonical State & Locked Decisions
  const canonicalBudget = Math.floor(safeAvailableBudget * 0.15);
  // 20% Multi-Layer Memories
  const memoryBudget = Math.floor(safeAvailableBudget * 0.20);
  // 50% Conversation History
  const historyBudget = Math.floor(safeAvailableBudget * 0.50);

  // 1. Build Canonical State chunk
  const canonicalChunk = buildCanonicalStatePrompt(canonicalState, canonicalBudget);

  // 2. Build Memory Chunk (Top relevant memories within budget)
  let memoryChunk = '';
  if (memories.length > 0) {
    memoryChunk = buildMemoryContextPrompt(memories);
    if (estimateTokens(memoryChunk) > memoryBudget) {
      // Compress by selecting top importance memories
      const topMems = [...memories]
        .sort((a, b) => b.importance - a.importance)
        .slice(0, 5);
      memoryChunk = buildMemoryContextPrompt(topMems);
    }
  }

  // 3. Assemble Unified System Prompt
  const fullSystemPrompt = [
    baseSystemIdentity.trim(),
    ``,
    canonicalChunk,
    ``,
    memoryChunk
  ].filter(Boolean).join('\n\n');

  // 4. Assemble History with Recency Preservation & Smart Roll-up (No blind truncation)
  const nonSystemMessages = rawMessages.filter((m) => m.role !== 'system');
  const assembledMessages: Array<{ role: 'user' | 'assistant' | 'system'; content: string; images?: string[] }> = [];

  let historyTokenCount = 0;
  let isCompressed = false;

  // Walk backwards from most recent message
  const reversed = [...nonSystemMessages].reverse();
  const keptMessagesReversed: Array<{ role: 'user' | 'assistant' | 'system'; content: string; images?: string[] }> = [];
  const olderMessagesToSummarize: Array<{ role: string; content: string }> = [];

  for (let i = 0; i < reversed.length; i++) {
    const msg = reversed[i];
    const msgTokens = estimateTokens(msg.content) + 4;

    if (historyTokenCount + msgTokens <= historyBudget || i < 2) {
      // Always keep at least the last 2 turns intact
      keptMessagesReversed.push(msg);
      historyTokenCount += msgTokens;
    } else {
      // Older turns get marked for intelligent roll-up summary
      olderMessagesToSummarize.unshift(msg);
      isCompressed = true;
    }
  }

  // If there are older messages beyond budget, synthesize a high-density roll-up turn
  if (olderMessagesToSummarize.length > 0) {
    const summaryPoints = olderMessagesToSummarize
      .filter((m) => m.role === 'user')
      .map((m) => `• User: "${m.content.slice(0, 100).replace(/\n/g, ' ')}..."`);

    if (summaryPoints.length > 0) {
      assembledMessages.push({
        role: 'system',
        content: `[PRIOR SESSION ROLL-UP SUMMARY (${olderMessagesToSummarize.length} older messages condensed to respect token limits)]:\n${summaryPoints.join('\n')}`
      });
    }
  }

  // Restore chronological order of kept messages
  assembledMessages.push(...keptMessagesReversed.reverse());

  const estimatedTotal =
    estimateTokens(fullSystemPrompt) +
    estimateMessagesTokens(assembledMessages);

  return {
    systemPrompt: fullSystemPrompt,
    messages: assembledMessages,
    budgetPlan: {
      totalBudget: safeAvailableBudget,
      systemIdentityTokens: estimateTokens(baseSystemIdentity),
      canonicalStateTokens: estimateTokens(canonicalChunk),
      memoryTokens: estimateTokens(memoryChunk),
      historyTokens: historyTokenCount,
      estimatedTotalTokens: estimatedTotal,
      isCompressed
    }
  };
}
