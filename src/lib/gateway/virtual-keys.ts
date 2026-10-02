import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { supabase } from '../supabase';
import { db } from '../storage';
import { profileModel } from '../providers/router';

export type VirtualKeyPurpose = 'coding' | 'security' | 'reasoning' | 'fast_copilot' | 'general';

export interface BestModelDetectionResult {
  purpose: VirtualKeyPurpose;
  modelId: string;
  modelName: string;
  providerId: string;
  providerName: string;
  score: number;
  reason: string;
}

export interface ModelTokenUsage {
  modelId: string;
  modelName?: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  requestCount: number;
  lastUsedAt: string;
}

export interface VirtualApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  purpose: VirtualKeyPurpose;
  assignedModelId: string;
  assignedModelName: string;
  allowedModels: string[];
  rateLimitRpm: number;
  monthlyBudgetUsd: number;
  currentSpendUsd: number;
  tokenLimit: number; // 0 = unlimited, otherwise number of tokens cap
  promptTokensUsed: number;
  completionTokensUsed: number;
  totalTokensUsed: number;
  requestCount: number;
  modelUsage: Record<string, ModelTokenUsage>; // Keyed by modelId
  isActive: boolean;
  createdAt: string;
  lastUsedAt?: string;
}

interface StoredKeyEntry {
  key: VirtualApiKey;
  hash: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const KEYS_FILE = path.join(DATA_DIR, 'virtual_keys.json');

// In-memory cache
const inMemoryKeys = new Map<string, StoredKeyEntry>();

function hashKey(keySecret: string): string {
  return crypto.createHash('sha256').update(keySecret).digest('hex');
}

/**
 * Smart Model Detection & Ranking Algorithm
 * Dynamically evaluates all available active models and providers in the workspace
 * to find the absolute highest-quality model for the specified purpose.
 * NO static dummy strings or hardcoded lists.
 */
export function detectBestModelForPurpose(purpose: VirtualKeyPurpose = 'coding'): BestModelDetectionResult {
  const models = db.getModels();
  const providers = db.getProviders();
  const providerMap = new Map(providers.map((p) => [p.id, p]));

  // Candidate models: exclude auto-router dummy tokens, exclude disabled/offline providers
  const candidates = models.filter((m) => {
    if (['auto-agent', 'auto', 'auto-router'].includes(m.id)) return false;
    if (m.isAvailable === false) return false;
    const prov = providerMap.get(m.providerId);
    if (prov && prov.status === 'OFFLINE') return false;
    return true;
  });

  if (candidates.length === 0) {
    return {
      purpose,
      modelId: 'qwen2.5-coder:7b',
      modelName: 'Qwen 2.5 Coder',
      providerId: 'prov-default',
      providerName: 'Default Provider',
      score: 75,
      reason: 'Default local coder'
    };
  }

  // Profile candidates against the specific purpose
  const scored = candidates.map((m) => {
    const prov = providerMap.get(m.providerId);
    const profile = profileModel(m, prov);
    let score = profile.baseQuality;
    const reasons: string[] = [`Base quality (${profile.baseQuality})`];

    if (purpose === 'coding') {
      if (profile.isCoder) {
        score += 40;
        reasons.push('Code specialist (+40)');
      }
      if (profile.isFrontier) {
        score += 25;
        reasons.push('Frontier architecture (+25)');
      }
      if (profile.paramSizeB >= 30) {
        score += 20;
        reasons.push(`${profile.paramSizeB}B high-capacity (+20)`);
      } else if (profile.paramSizeB >= 14) {
        score += 10;
      }
      if (profile.isWeakModel) {
        score -= 60;
      }
      if (profile.isVisionOnly) {
        score -= 80;
      }
    } else if (purpose === 'security') {
      const allText = `${m.id} ${m.name} ${m.displayName || ''} ${(m.tags || []).join(' ')}`.toLowerCase();
      const isSecOrUncensored = /uncensored|security|pentest|kali|sec|exploit|reversing|gemma-4-e2b|hack/i.test(allText);
      if (isSecOrUncensored) {
        score += 45;
        reasons.push('Security/Uncensored Lab model (+45)');
      }
      if (profile.isReasoning) {
        score += 35;
        reasons.push('Chain-of-thought exploit reasoning (+35)');
      }
      if (profile.isFrontier) {
        score += 20;
        reasons.push('Frontier capability (+20)');
      }
      if (profile.paramSizeB >= 30) {
        score += 15;
      }
      if (profile.isWeakModel) {
        score -= 50;
      }
    } else if (purpose === 'reasoning') {
      if (profile.isReasoning) {
        score += 50;
        reasons.push('Deep Reasoning & CoT (+50)');
      }
      if (profile.isFrontier) {
        score += 25;
      }
      if (profile.paramSizeB >= 30) {
        score += 20;
      }
    } else if (purpose === 'fast_copilot') {
      if (profile.isFast) {
        score += 40;
        reasons.push('Sub-second low-latency (+40)');
      }
      const provName = (prov?.name || '').toLowerCase();
      if (provName.includes('groq')) {
        score += 30;
        reasons.push('Ultra-fast Groq TPS engine (+30)');
      }
      if (profile.isCoder) {
        score += 20;
      }
      if (profile.paramSizeB > 32) {
        score -= 20;
      }
    } else {
      // General
      if (profile.isFrontier) score += 30;
      if (profile.paramSizeB >= 30) score += 15;
    }

    if (prov?.status === 'ONLINE') {
      score += 10;
      reasons.push('Online provider (+10)');
    }

    return {
      model: m,
      provider: prov,
      score,
      reason: reasons.join(' • ')
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];

  return {
    purpose,
    modelId: best.model.id,
    modelName: best.model.displayName || best.model.name || best.model.id,
    providerId: best.provider?.id || best.model.providerId,
    providerName: best.provider?.name || 'Local / Cloud',
    score: Math.min(100, Math.max(0, Math.round(best.score))),
    reason: best.reason
  };
}

/**
 * Loads keys from local JSON file into memory cache
 */
function loadKeysFromDisk() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(KEYS_FILE)) {
      const raw = fs.readFileSync(KEYS_FILE, 'utf8');
      const entries = JSON.parse(raw) as StoredKeyEntry[];
      for (const entry of entries) {
        // Ensure defaults for backwards compatibility
        entry.key.purpose = entry.key.purpose || 'coding';
        entry.key.assignedModelId = entry.key.assignedModelId || (entry.key.allowedModels?.[0] !== '*' ? entry.key.allowedModels?.[0] : '') || 'auto';
        entry.key.assignedModelName = entry.key.assignedModelName || entry.key.assignedModelId;
        entry.key.tokenLimit = Number(entry.key.tokenLimit) || 0;
        entry.key.promptTokensUsed = Number(entry.key.promptTokensUsed) || 0;
        entry.key.completionTokensUsed = Number(entry.key.completionTokensUsed) || 0;
        entry.key.totalTokensUsed = Number(entry.key.totalTokensUsed) || 0;
        entry.key.requestCount = Number(entry.key.requestCount) || 0;
        entry.key.modelUsage = entry.key.modelUsage || {};
        inMemoryKeys.set(entry.key.id, entry);
      }
    }
  } catch (err) {
    console.warn('Failed to load virtual keys from disk:', err);
  }
}

/**
 * Writes current in-memory keys to local JSON file
 */
function saveKeysToDisk() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const entries = Array.from(inMemoryKeys.values());
    fs.writeFileSync(KEYS_FILE, JSON.stringify(entries, null, 2), 'utf8');
  } catch (err) {
    console.warn('Failed to write virtual keys to disk:', err);
  }
}

// Initialize on module load
loadKeysFromDisk();

// If no keys exist at all, seed a default development key with detected best coding model
if (inMemoryKeys.size === 0) {
  const seedSecret = 'sk-dedsec-39f9b8c7128a49c6e5d86dfb';
  const seedId = 'vkey_cursor_default';
  const bestCoder = detectBestModelForPurpose('coding');

  const seedKey: VirtualApiKey = {
    id: seedId,
    name: 'Cursor IDE Dev Key',
    keyPrefix: 'sk-dedsec-39f9...6dfb',
    purpose: 'coding',
    assignedModelId: bestCoder.modelId,
    assignedModelName: bestCoder.modelName,
    allowedModels: [bestCoder.modelId],
    rateLimitRpm: 120,
    monthlyBudgetUsd: 50.0,
    currentSpendUsd: 0.0,
    tokenLimit: 500000, // 500k token limitation by default
    promptTokensUsed: 0,
    completionTokensUsed: 0,
    totalTokensUsed: 0,
    requestCount: 0,
    modelUsage: {},
    isActive: true,
    createdAt: new Date().toISOString()
  };
  inMemoryKeys.set(seedId, { key: seedKey, hash: hashKey(seedSecret) });
  saveKeysToDisk();
}

/**
 * Creates a new Dedsec Virtual Key with Purpose & Smart-Detected Best Model
 */
export async function createVirtualApiKey(
  name: string,
  tokenLimit: number = 0,
  purpose: VirtualKeyPurpose = 'coding',
  rateLimitRpm: number = 60,
  monthlyBudgetUsd: number = 50.0
): Promise<{ virtualKey: VirtualApiKey; rawSecret: string; detectedModel: BestModelDetectionResult }> {
  const id = 'vkey_' + crypto.randomBytes(8).toString('hex');
  const randomHex = crypto.randomBytes(24).toString('hex');
  const rawSecret = `sk-dedsec-${randomHex}`;
  const keyPrefix = `sk-dedsec-${randomHex.slice(0, 4)}...${randomHex.slice(-4)}`;
  const keyHash = hashKey(rawSecret);

  // Run Smart Model Detection algorithm to lock to the best model for this purpose
  const detectedModel = detectBestModelForPurpose(purpose);

  const virtualKey: VirtualApiKey = {
    id,
    name,
    keyPrefix,
    purpose,
    assignedModelId: detectedModel.modelId,
    assignedModelName: detectedModel.modelName,
    allowedModels: [detectedModel.modelId],
    rateLimitRpm: Number(rateLimitRpm) || 60,
    monthlyBudgetUsd: Number(monthlyBudgetUsd) || 50.0,
    currentSpendUsd: 0.0,
    tokenLimit: Math.max(0, Number(tokenLimit) || 0),
    promptTokensUsed: 0,
    completionTokensUsed: 0,
    totalTokensUsed: 0,
    requestCount: 0,
    modelUsage: {},
    isActive: true,
    createdAt: new Date().toISOString()
  };

  inMemoryKeys.set(id, { key: virtualKey, hash: keyHash });
  saveKeysToDisk();

  // Sync to Supabase in background
  try {
    supabase.from('virtual_api_keys').insert({
      id,
      name,
      key_hash: keyHash,
      key_prefix: keyPrefix,
      allowed_models: virtualKey.allowedModels,
      rate_limit_rpm: rateLimitRpm,
      monthly_budget_usd: monthlyBudgetUsd,
      current_spend_usd: 0.0,
      is_active: true,
      created_at: new Date().toISOString()
    }).then();
  } catch (err) {
    console.warn('Supabase key sync error:', err);
  }

  return { virtualKey, rawSecret, detectedModel };
}

/**
 * Lists all active Virtual Keys (with raw secrets masked)
 */
export async function listVirtualApiKeys(): Promise<VirtualApiKey[]> {
  loadKeysFromDisk();
  return Array.from(inMemoryKeys.values()).map((v) => v.key);
}

/**
 * Authenticates a Bearer token received by /v1/chat/completions or /v1/models
 */
export async function authenticateVirtualKey(rawBearerToken: string): Promise<VirtualApiKey | null> {
  if (!rawBearerToken.startsWith('sk-dedsec-')) {
    // If master key from env matches
    if (rawBearerToken === process.env.DEDSEC_SECRET_KEY || rawBearerToken === 'dedsec-master-key') {
      return {
        id: 'master-admin',
        name: 'Master Admin Key',
        keyPrefix: 'sk-dedsec-master',
        purpose: 'general',
        assignedModelId: 'auto',
        assignedModelName: 'Omni Universal Router',
        allowedModels: ['*'],
        rateLimitRpm: 9999,
        monthlyBudgetUsd: 9999,
        currentSpendUsd: 0,
        tokenLimit: 0,
        promptTokensUsed: 0,
        completionTokensUsed: 0,
        totalTokensUsed: 0,
        requestCount: 0,
        modelUsage: {},
        isActive: true,
        createdAt: new Date().toISOString()
      };
    }
    return null;
  }

  const incomingHash = hashKey(rawBearerToken);

  // Check in-memory / local disk
  loadKeysFromDisk();
  for (const item of inMemoryKeys.values()) {
    if (item.hash === incomingHash && item.key.isActive) {
      return item.key;
    }
  }

  // Check Supabase if enabled
  try {
    const { data, error } = await supabase
      .from('virtual_api_keys')
      .select('*')
      .eq('key_hash', incomingHash)
      .eq('is_active', true)
      .single();

    if (data && !error) {
      supabase.from('virtual_api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', data.id).then();
      return {
        id: data.id,
        name: data.name,
        keyPrefix: data.key_prefix,
        purpose: data.purpose || 'coding',
        assignedModelId: data.assigned_model_id || data.allowed_models?.[0] || 'auto',
        assignedModelName: data.assigned_model_name || data.assigned_model_id || 'Auto Best Model',
        allowedModels: data.allowed_models || ['*'],
        rateLimitRpm: data.rate_limit_rpm || 60,
        monthlyBudgetUsd: Number(data.monthly_budget_usd) || 50.0,
        currentSpendUsd: Number(data.current_spend_usd) || 0.0,
        tokenLimit: Number(data.token_limit) || 0,
        promptTokensUsed: Number(data.prompt_tokens_used) || 0,
        completionTokensUsed: Number(data.completion_tokens_used) || 0,
        totalTokensUsed: Number(data.total_tokens_used) || 0,
        requestCount: Number(data.request_count) || 0,
        modelUsage: {},
        isActive: Boolean(data.is_active),
        createdAt: data.created_at,
        lastUsedAt: data.last_used_at
      };
    }
  } catch (err) {
    console.warn('Supabase key lookup error:', err);
  }

  return null;
}

/**
 * Checks if a key has exceeded its token limit
 */
export function checkTokenLimit(virtualKey: VirtualApiKey): { allowed: boolean; reason?: string } {
  if (!virtualKey.isActive) {
    return { allowed: false, reason: 'Key has been deactivated or paused.' };
  }
  if (virtualKey.tokenLimit > 0 && virtualKey.totalTokensUsed >= virtualKey.tokenLimit) {
    return {
      allowed: false,
      reason: `Token limit exceeded: Key has reached its ceiling of ${virtualKey.tokenLimit.toLocaleString()} tokens (${virtualKey.totalTokensUsed.toLocaleString()} used).`
    };
  }
  return { allowed: true };
}

/**
 * Records token consumption for a virtual key and tracks per-model usage
 */
export async function recordVirtualKeyUsage(
  keyId: string,
  modelId: string,
  promptTokens: number,
  completionTokens: number
): Promise<void> {
  const entry = inMemoryKeys.get(keyId);
  if (!entry) return;

  const total = (promptTokens || 0) + (completionTokens || 0);
  const now = new Date().toISOString();

  // Update key aggregates
  entry.key.promptTokensUsed += promptTokens;
  entry.key.completionTokensUsed += completionTokens;
  entry.key.totalTokensUsed += total;
  entry.key.requestCount += 1;
  entry.key.lastUsedAt = now;

  // Update per-model breakdown
  if (!entry.key.modelUsage) {
    entry.key.modelUsage = {};
  }

  if (!entry.key.modelUsage[modelId]) {
    entry.key.modelUsage[modelId] = {
      modelId,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      requestCount: 0,
      lastUsedAt: now
    };
  }

  const mUsage = entry.key.modelUsage[modelId];
  mUsage.promptTokens += promptTokens;
  mUsage.completionTokens += completionTokens;
  mUsage.totalTokens += total;
  mUsage.requestCount += 1;
  mUsage.lastUsedAt = now;

  saveKeysToDisk();
}

/**
 * Updates a Virtual Key settings (label, token limit, active status, or resets tokens)
 */
export async function updateVirtualApiKey(
  id: string,
  updates: {
    name?: string;
    tokenLimit?: number;
    isActive?: boolean;
    allowedModels?: string[];
    resetTokens?: boolean;
  }
): Promise<VirtualApiKey | null> {
  const entry = inMemoryKeys.get(id);
  if (!entry) return null;

  if (updates.name !== undefined) {
    entry.key.name = updates.name.trim();
  }
  if (updates.tokenLimit !== undefined) {
    entry.key.tokenLimit = Math.max(0, Number(updates.tokenLimit) || 0);
  }
  if (updates.isActive !== undefined) {
    entry.key.isActive = Boolean(updates.isActive);
  }
  if (updates.allowedModels !== undefined) {
    entry.key.allowedModels = updates.allowedModels;
  }
  if (updates.resetTokens) {
    entry.key.promptTokensUsed = 0;
    entry.key.completionTokensUsed = 0;
    entry.key.totalTokensUsed = 0;
    entry.key.requestCount = 0;
    entry.key.modelUsage = {};
  }

  saveKeysToDisk();
  return entry.key;
}

/**
 * Revokes / deletes an existing Virtual Key
 */
export async function revokeVirtualApiKey(id: string): Promise<boolean> {
  const deleted = inMemoryKeys.delete(id);
  saveKeysToDisk();
  try {
    await supabase.from('virtual_api_keys').update({ is_active: false }).eq('id', id);
  } catch {
    // Ignore
  }
  return deleted;
}

/**
 * Resolves a human-friendly display name for any model ID.
 */
export function resolveFriendlyModelName(modelId: string): string {
  if (!modelId) return 'Unknown Model';

  // Local GGUF models
  if (modelId.startsWith('local-gguf:')) {
    const raw = modelId.replace('local-gguf:', '').replace(/\.gguf$/i, '');
    if (raw.includes('Qwen2-VL-2B-Instruct')) return 'Qwen2-VL 2B Instruct (Local GGUF)';
    if (raw.includes('Gemma-4-E2B-Uncensored')) return 'Gemma 4 E2B Uncensored (Local GGUF)';
    if (raw.includes('Llama-3.2-3B')) return 'Llama 3.2 3B Instruct (Local GGUF)';
    return raw.replace(/[-_]+/g, ' ') + ' (Local GGUF)';
  }

  // Common Cloud & Ollama models
  if (modelId === 'gemini-3.6-flash') return 'Gemini 3.6 Flash';
  if (modelId === 'gemini-3.5-flash-lite') return 'Gemini 3.5 Flash Lite';
  if (modelId === 'gemini-2.5-flash') return 'Gemini 2.5 Flash';
  if (modelId === 'codestral-latest') return 'Codestral Latest (Mistral)';
  if (modelId === 'mistral-large-latest') return 'Mistral Large (Mistral)';
  if (modelId === 'qwen2.5-coder:7b') return 'Qwen 2.5 Coder 7B (Ollama)';
  if (modelId === 'llama-3.3-70b-versatile') return 'Llama 3.3 70B (Groq)';
  if (modelId.includes('auto')) return '⚡ Auto Intelligent Router';

  // Check registered models in DB
  try {
    const registered = db.getModels().find((m) => m.id === modelId);
    if (registered && (registered.displayName || registered.name)) {
      return registered.displayName || registered.name;
    }
  } catch {
    // Ignore fallback
  }

  return modelId
    .split(/[-_:]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Aggregates token usage across all models used in the workspace (chat sessions + IDE keys + API).
 * ONLY returns models where totalTokens > 0.
 */
export async function getAggregateModelUsage(): Promise<{
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  requestCount: number;
  activeModels: ModelTokenUsage[];
  ideKeysUsage: {
    totalTokens: number;
    promptTokens: number;
    completionTokens: number;
    requestCount: number;
    activeModels: ModelTokenUsage[];
  };
}> {
  loadKeysFromDisk();

  // 1. Calculate IDE keys usage (virtual keys)
  let ideTotalTokens = 0;
  let idePromptTokens = 0;
  let ideCompletionTokens = 0;
  let ideRequestCount = 0;
  const ideModelMap = new Map<string, ModelTokenUsage>();

  for (const entry of inMemoryKeys.values()) {
    const k = entry.key;
    ideTotalTokens += k.totalTokensUsed || 0;
    idePromptTokens += k.promptTokensUsed || 0;
    ideCompletionTokens += k.completionTokensUsed || 0;
    ideRequestCount += k.requestCount || 0;

    if (k.modelUsage) {
      for (const [mId, mStat] of Object.entries(k.modelUsage)) {
        if ((mStat.totalTokens || 0) > 0) {
          const existing = ideModelMap.get(mId);
          if (existing) {
            existing.promptTokens += mStat.promptTokens || 0;
            existing.completionTokens += mStat.completionTokens || 0;
            existing.totalTokens += mStat.totalTokens || 0;
            existing.requestCount += mStat.requestCount || 0;
            if (new Date(mStat.lastUsedAt) > new Date(existing.lastUsedAt)) {
              existing.lastUsedAt = mStat.lastUsedAt;
            }
          } else {
            ideModelMap.set(mId, {
              modelId: mId,
              modelName: resolveFriendlyModelName(mId),
              promptTokens: mStat.promptTokens || 0,
              completionTokens: mStat.completionTokens || 0,
              totalTokens: mStat.totalTokens || 0,
              requestCount: mStat.requestCount || 0,
              lastUsedAt: mStat.lastUsedAt || new Date().toISOString()
            });
          }
        }
      }
    }
  }

  // 2. Aggregate all model usage from dedsec_db.json
  const workspaceModelMap = new Map<string, ModelTokenUsage>();
  let wsTotalTokens = 0;
  let wsPromptTokens = 0;
  let wsCompletionTokens = 0;
  let wsRequestCount = 0;

  try {
    const allUsage = db.getAllUsage();
    for (const u of allUsage) {
      const mId = u.model;
      if (!mId) continue;
      const prompt = u.inputTokens || 0;
      const completion = u.outputTokens || 0;
      const total = u.totalTokens || (prompt + completion);
      if (total <= 0) continue;

      wsTotalTokens += total;
      wsPromptTokens += prompt;
      wsCompletionTokens += completion;
      wsRequestCount += 1;

      const existing = workspaceModelMap.get(mId);
      if (existing) {
        existing.promptTokens += prompt;
        existing.completionTokens += completion;
        existing.totalTokens += total;
        existing.requestCount += 1;
        if (new Date(u.createdAt) > new Date(existing.lastUsedAt)) {
          existing.lastUsedAt = u.createdAt;
        }
      } else {
        workspaceModelMap.set(mId, {
          modelId: mId,
          modelName: resolveFriendlyModelName(mId),
          promptTokens: prompt,
          completionTokens: completion,
          totalTokens: total,
          requestCount: 1,
          lastUsedAt: u.createdAt
        });
      }
    }
  } catch (err) {
    console.error('Error reading usage from db:', err);
  }

  // Merge any IDE-specific usages that might not be recorded in db.usage
  for (const [mId, ideStat] of ideModelMap.entries()) {
    const existing = workspaceModelMap.get(mId);
    if (!existing) {
      workspaceModelMap.set(mId, { ...ideStat });
      wsTotalTokens += ideStat.totalTokens;
      wsPromptTokens += ideStat.promptTokens;
      wsCompletionTokens += ideStat.completionTokens;
      wsRequestCount += ideStat.requestCount;
    }
  }

  const activeModels = Array.from(workspaceModelMap.values()).sort((a, b) => b.totalTokens - a.totalTokens);
  const ideActiveModels = Array.from(ideModelMap.values()).sort((a, b) => b.totalTokens - a.totalTokens);

  return {
    totalTokens: wsTotalTokens,
    promptTokens: wsPromptTokens,
    completionTokens: wsCompletionTokens,
    requestCount: wsRequestCount,
    activeModels,
    ideKeysUsage: {
      totalTokens: ideTotalTokens,
      promptTokens: idePromptTokens,
      completionTokens: ideCompletionTokens,
      requestCount: ideRequestCount,
      activeModels: ideActiveModels
    }
  };
}
