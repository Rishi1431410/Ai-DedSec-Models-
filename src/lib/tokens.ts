/**
 * Token Counter and Context Window Calculator
 * Provides fast, accurate character/word-based estimation compatible with BPE/SentencePiece tokenizers,
 * context percentage calculator, and cost modeling per provider.
 */

export interface TokenEstimation {
  estimatedTokens: number;
  wordCount: number;
  charCount: number;
}

/**
 * Accurately estimate token count for English, source code, and JSON payloads.
 * On average:
 * - English text: ~4 chars per token
 * - Code and technical logs: ~3 chars per token
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  
  // Heuristic based on character density and whitespace
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  
  const words = trimmed.split(/\s+/).length;
  const chars = trimmed.length;
  
  // Technical code/symbols have a higher token-to-character ratio
  const codeSymbolMatches = text.match(/[{}[\]()<>=;:.,\/\\]/g);
  const symbolCount = codeSymbolMatches ? codeSymbolMatches.length : 0;
  
  const baseTokens = Math.max(words, Math.ceil(chars / 3.8));
  const symbolTokens = Math.ceil(symbolCount * 0.4);
  
  return Math.ceil(baseTokens + symbolTokens);
}

export function estimateMessagesTokens(messages: Array<{ role: string; content: string }>): number {
  let total = 0;
  for (const msg of messages) {
    total += 4; // overhead per message framing
    total += estimateTokens(msg.content);
  }
  total += 2; // conversation priming
  return total;
}

/**
 * Compute context utilization percentage
 */
export function computeContextUtilization(usedTokens: number, contextLimit: number): {
  usedTokens: number;
  contextLimit: number;
  percentage: number;
  remainingTokens: number;
  isWarning: boolean;
  isCritical: boolean;
} {
  const limit = contextLimit > 0 ? contextLimit : 8192;
  const percentage = Math.min(100, Math.round((usedTokens / limit) * 100));
  const remaining = Math.max(0, limit - usedTokens);
  
  return {
    usedTokens,
    contextLimit: limit,
    percentage,
    remainingTokens: remaining,
    isWarning: percentage >= 75 && percentage < 90,
    isCritical: percentage >= 90
  };
}

/**
 * Cost calculator per million tokens (USD)
 */
const MODEL_PRICING: Record<string, { inputPerM: number; outputPerM: number }> = {
  // Local models are free ($0.00)
  'ollama': { inputPerM: 0, outputPerM: 0 },
  'llamacpp': { inputPerM: 0, outputPerM: 0 },
  // Cloud providers
  'gpt-4o': { inputPerM: 2.50, outputPerM: 10.00 },
  'gpt-4o-mini': { inputPerM: 0.15, outputPerM: 0.60 },
  'claude-3-5-sonnet': { inputPerM: 3.00, outputPerM: 15.00 },
  'claude-3-5-haiku': { inputPerM: 0.80, outputPerM: 4.00 },
  'groq/llama-3.3-70b': { inputPerM: 0.59, outputPerM: 0.79 },
  'deepseek-chat': { inputPerM: 0.14, outputPerM: 0.28 },
};

export function calculateCost(model: string, inputTokens: number, outputTokens: number, isLocal = false): number {
  if (isLocal) return 0;
  
  const pricing = MODEL_PRICING[model.toLowerCase()] || { inputPerM: 1.0, outputPerM: 3.0 };
  const inputCost = (inputTokens / 1_000_000) * pricing.inputPerM;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputPerM;
  
  return Number((inputCost + outputCost).toFixed(6));
}
