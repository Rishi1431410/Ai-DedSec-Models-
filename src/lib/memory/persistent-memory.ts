import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { supabase } from '../supabase';

export type MemoryCategory =
  | 'user_preference'
  | 'project_fact'
  | 'instruction'
  | 'conversation_insight'
  | 'code_pattern'
  | 'working_context'
  | 'task_milestone';

export type MemoryLayer = 'working' | 'episodic' | 'semantic' | 'task' | 'procedural';

export function inferMemoryLayer(category: MemoryCategory): MemoryLayer {
  switch (category) {
    case 'working_context':
      return 'working';
    case 'conversation_insight':
      return 'episodic';
    case 'task_milestone':
      return 'task';
    case 'user_preference':
    case 'project_fact':
      return 'semantic';
    case 'instruction':
    case 'code_pattern':
      return 'procedural';
    default:
      return 'semantic';
  }
}

export type MemoryScope = 'global' | 'session';

export interface MemoryGraphLink {
  targetId: string;
  relation: 'same_topic' | 'derived_from' | 'refines' | 'contradicts';
  weight?: number;
}

export interface MemoryEntry {
  id: string;
  content: string;
  category: MemoryCategory;
  layer?: MemoryLayer;
  scope: MemoryScope;
  sourceConversationId?: string;
  sourceModel?: string;
  importance: number; // 1 to 5 (5 is critical invariant)
  halfLifeDays: number; // Adaptive decay: preferences (90d), facts (45d), session (7d)
  createdAt: string;
  lastAccessedAt: string;
  accessCount: number;
  graphLinks: MemoryGraphLink[];
  embedding?: number[]; // Vector representation
}

export interface MemoryAuditLog {
  id: string;
  timestamp: string;
  action: 'CAPTURED' | 'RETRIEVED' | 'UPDATED' | 'DECAYED' | 'DELETED' | 'MANUAL_CREATE';
  memoryId?: string;
  memoryContent?: string;
  query?: string;
  modelUsed?: string;
  relevanceScore?: number;
}

interface MemoryStoreData {
  version: string;
  memories: MemoryEntry[];
  auditLogs: MemoryAuditLog[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const MEMORY_FILE = path.join(DATA_DIR, 'persistent_memory.json');

// In-memory cache for ultra-low latency
let memoryStore: MemoryStoreData = {
  version: '2.0.0',
  memories: [],
  auditLogs: []
};

// Simple fast deterministic semantic vector embedding generator (384-dimensional dense projection)
// Creates consistent semantic vector spaces offline without external API latency.
function generateLocalEmbedding(text: string): number[] {
  const clean = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const words = clean.split(/\s+/).filter(Boolean);
  const DIM = 128;
  const vector = new Array(DIM).fill(0);

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const hash = crypto.createHash('sha256').update(word).digest();
    for (let j = 0; j < DIM; j++) {
      const byteVal = hash[j % hash.length];
      const sign = (byteVal % 2 === 0) ? 1 : -1;
      const weight = (byteVal / 255) * (1 / Math.sqrt(i + 1));
      vector[j] += sign * weight;
    }
  }

  // Normalize to unit vector
  const norm = Math.sqrt(vector.reduce((acc, val) => acc + val * val, 0));
  if (norm > 0) {
    for (let i = 0; i < DIM; i++) {
      vector[i] = vector[i] / norm;
    }
  }

  return vector;
}

function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : Math.max(0, dotProduct / denom);
}

/**
 * Calculates adaptive decay score based on half-life
 */
export function calculateDecayScore(entry: MemoryEntry): number {
  const now = Date.now();
  const lastTime = new Date(entry.lastAccessedAt || entry.createdAt).getTime();
  const elapsedDays = Math.max(0, (now - lastTime) / (1000 * 60 * 60 * 24));
  const halfLife = entry.halfLifeDays || 45;
  // Exponential decay: score = 0.5 ^ (elapsedDays / halfLife)
  const decayMultiplier = Math.pow(0.5, elapsedDays / halfLife);
  // Boost based on access count and importance
  const importanceBoost = 1 + (entry.importance - 1) * 0.1;
  const accessBoost = Math.min(1.5, 1 + Math.log10(entry.accessCount + 1) * 0.2);
  return Math.min(1.0, decayMultiplier * importanceBoost * accessBoost);
}

function loadMemoryFromDisk() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(MEMORY_FILE)) {
      const raw = fs.readFileSync(MEMORY_FILE, 'utf8');
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.memories)) {
        memoryStore = {
          version: data.version || '2.0.0',
          memories: data.memories,
          auditLogs: data.auditLogs || []
        };
        return;
      }
    }
  } catch (err) {
    console.warn('Failed to read memory file from disk:', err);
  }

  // Seed default core memories if empty
  seedDefaultMemories();
}

function saveMemoryToDisk() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(MEMORY_FILE, JSON.stringify(memoryStore, null, 2), 'utf8');
  } catch (err) {
    console.warn('Failed to write memory file to disk:', err);
  }
}

function seedDefaultMemories() {
  const now = new Date().toISOString();
  const defaultItems: Omit<MemoryEntry, 'id' | 'embedding'>[] = [
    {
      content: 'Prefers modern, clean dark/light mode with sleek aesthetics and no template slop.',
      category: 'user_preference',
      scope: 'global',
      importance: 5,
      halfLifeDays: 120,
      createdAt: now,
      lastAccessedAt: now,
      accessCount: 1,
      graphLinks: []
    },
    {
      content: 'Primary project architecture: Next.js 16 with Turbopack, Supabase persistence, and local GGUF models via llama.cpp.',
      category: 'project_fact',
      scope: 'global',
      importance: 5,
      halfLifeDays: 90,
      createdAt: now,
      lastAccessedAt: now,
      accessCount: 1,
      graphLinks: []
    },
    {
      content: 'Uses Virtual API Gateway (/v1) with custom token limitations for Cursor, VS Code, and Claude Code.',
      category: 'instruction',
      scope: 'global',
      importance: 4,
      halfLifeDays: 90,
      createdAt: now,
      lastAccessedAt: now,
      accessCount: 1,
      graphLinks: []
    }
  ];

  memoryStore.memories = defaultItems.map((item, idx) => {
    const id = `mem_init_${idx + 1}`;
    return {
      ...item,
      id,
      embedding: generateLocalEmbedding(item.content)
    };
  });

  memoryStore.auditLogs = [
    {
      id: 'log_' + Date.now(),
      timestamp: now,
      action: 'CAPTURED',
      memoryContent: 'Initialized foundational cross-model memory ledger.'
    }
  ];

  saveMemoryToDisk();
}

// Initialize on module import
loadMemoryFromDisk();

/**
 * Retrieves all stored memories with calculated live decay scores
 */
export async function getAllMemories(): Promise<Array<MemoryEntry & { decayScore: number }>> {
  loadMemoryFromDisk();
  return memoryStore.memories.map((m) => ({
    ...m,
    decayScore: Number(calculateDecayScore(m).toFixed(3))
  }));
}

/**
 * Retrieves memory audit logs
 */
export async function getMemoryAuditLogs(limit: number = 50): Promise<MemoryAuditLog[]> {
  loadMemoryFromDisk();
  return (memoryStore.auditLogs || []).slice(-limit).reverse();
}

/**
 * Creates a new memory entry with embedding and links
 */
export async function addMemoryEntry(params: {
  content: string;
  category: MemoryCategory;
  layer?: MemoryLayer;
  scope?: MemoryScope;
  sourceConversationId?: string;
  sourceModel?: string;
  importance?: number;
  halfLifeDays?: number;
}): Promise<MemoryEntry> {
  loadMemoryFromDisk();
  const id = 'mem_' + crypto.randomBytes(8).toString('hex');
  const now = new Date().toISOString();

  const defaultHalfLife =
    params.category === 'user_preference' ? 120 :
    params.category === 'project_fact' ? 90 :
    params.category === 'instruction' ? 60 : 30;

  const embedding = generateLocalEmbedding(params.content);

  // Link to related existing memories (semantic graph linking)
  const graphLinks: MemoryGraphLink[] = [];
  for (const existing of memoryStore.memories) {
    if (existing.embedding) {
      const sim = cosineSimilarity(embedding, existing.embedding);
      if (sim > 0.65) {
        graphLinks.push({
          targetId: existing.id,
          relation: 'same_topic',
          weight: Number(sim.toFixed(2))
        });
      }
    }
  }

  const newEntry: MemoryEntry = {
    id,
    content: params.content.trim(),
    category: params.category,
    layer: params.layer || inferMemoryLayer(params.category),
    scope: params.scope || 'global',
    sourceConversationId: params.sourceConversationId,
    sourceModel: params.sourceModel,
    importance: Math.min(5, Math.max(1, params.importance || 3)),
    halfLifeDays: params.halfLifeDays || defaultHalfLife,
    createdAt: now,
    lastAccessedAt: now,
    accessCount: 1,
    graphLinks,
    embedding
  };

  memoryStore.memories.unshift(newEntry);

  // Add audit log
  memoryStore.auditLogs.push({
    id: 'log_' + crypto.randomBytes(6).toString('hex'),
    timestamp: now,
    action: 'CAPTURED',
    memoryId: id,
    memoryContent: newEntry.content,
    modelUsed: params.sourceModel
  });

  saveMemoryToDisk();

  // Async sync to Supabase if available
  try {
    supabase.from('persistent_memories').insert({
      id: newEntry.id,
      content: newEntry.content,
      category: newEntry.category,
      scope: newEntry.scope,
      source_model: newEntry.sourceModel,
      importance: newEntry.importance,
      created_at: newEntry.createdAt
    }).then();
  } catch {
    // Ignore Supabase offline
  }

  return newEntry;
}

/**
 * Updates an existing memory entry
 */
export async function updateMemoryEntry(
  id: string,
  updates: Partial<Pick<MemoryEntry, 'content' | 'category' | 'scope' | 'importance' | 'halfLifeDays'>>
): Promise<MemoryEntry | null> {
  loadMemoryFromDisk();
  const entry = memoryStore.memories.find((m) => m.id === id);
  if (!entry) return null;

  if (updates.content) {
    entry.content = updates.content.trim();
    entry.embedding = generateLocalEmbedding(entry.content);
  }
  if (updates.category) entry.category = updates.category;
  if (updates.scope) entry.scope = updates.scope;
  if (updates.importance !== undefined) entry.importance = updates.importance;
  if (updates.halfLifeDays !== undefined) entry.halfLifeDays = updates.halfLifeDays;

  entry.lastAccessedAt = new Date().toISOString();

  memoryStore.auditLogs.push({
    id: 'log_' + crypto.randomBytes(6).toString('hex'),
    timestamp: new Date().toISOString(),
    action: 'UPDATED',
    memoryId: id,
    memoryContent: entry.content
  });

  saveMemoryToDisk();
  return entry;
}

/**
 * Deletes a memory entry
 */
export async function deleteMemoryEntry(id: string): Promise<boolean> {
  loadMemoryFromDisk();
  const initialLen = memoryStore.memories.length;
  memoryStore.memories = memoryStore.memories.filter((m) => m.id !== id);
  const deleted = memoryStore.memories.length < initialLen;

  if (deleted) {
    memoryStore.auditLogs.push({
      id: 'log_' + crypto.randomBytes(6).toString('hex'),
      timestamp: new Date().toISOString(),
      action: 'DELETED',
      memoryId: id
    });
    saveMemoryToDisk();
    try {
      supabase.from('persistent_memories').delete().eq('id', id).then();
    } catch {
      // Ignore
    }
  }

  return deleted;
}

/**
 * Clears all memory entries
 */
export async function clearAllMemories(): Promise<void> {
  memoryStore.memories = [];
  memoryStore.auditLogs.push({
    id: 'log_' + crypto.randomBytes(6).toString('hex'),
    timestamp: new Date().toISOString(),
    action: 'DELETED',
    memoryContent: 'Cleared all persistent cross-model memories'
  });
  saveMemoryToDisk();
}

/**
 * Synchronous hybrid semantic search across global and session memories.
 */
export function retrieveRelevantMemoriesSync(
  query: string,
  topN: number = 5,
  conversationId?: string
): Array<MemoryEntry & { relevanceScore: number; decayScore: number }> {
  loadMemoryFromDisk();
  if (!query || memoryStore.memories.length === 0) return [];

  const queryEmbedding = generateLocalEmbedding(query);
  const queryLower = query.toLowerCase();

  const scoredMemories: Array<MemoryEntry & { relevanceScore: number; decayScore: number }> = [];

  for (const entry of memoryStore.memories) {
    if (entry.scope === 'session' && conversationId && entry.sourceConversationId && entry.sourceConversationId !== conversationId) {
      continue;
    }

    const decay = calculateDecayScore(entry);
    let sim = 0;
    if (entry.embedding) {
      sim = cosineSimilarity(queryEmbedding, entry.embedding);
    }

    const entryLower = entry.content.toLowerCase();
    let keywordBoost = 0;
    const words = queryLower.split(/\s+/).filter((w) => w.length > 3);
    for (const word of words) {
      if (entryLower.includes(word)) {
        keywordBoost += 0.15;
      }
    }

    const categoryWeight =
      entry.category === 'user_preference' ? 1.2 :
      entry.category === 'instruction' ? 1.2 :
      entry.category === 'project_fact' ? 1.1 : 1.0;

    const finalScore = Math.min(1.0, (sim * 0.7 + keywordBoost * 0.3) * decay * categoryWeight);

    if (finalScore >= 0.25) {
      scoredMemories.push({
        ...entry,
        relevanceScore: Number(finalScore.toFixed(3)),
        decayScore: Number(decay.toFixed(3))
      });
    }
  }

  scoredMemories.sort((a, b) => b.relevanceScore - a.relevanceScore);
  return scoredMemories.slice(0, topN);
}

/**
 * Contextual Retrieval (RAG for Memory)
 * Performs hybrid semantic search across global and session memories,
 * factoring in relevance, adaptive decay, and importance.
 */
export async function retrieveRelevantMemories(params: {
  query: string;
  conversationId?: string;
  topN?: number;
  minRelevance?: number;
  modelUsed?: string;
}): Promise<Array<MemoryEntry & { relevanceScore: number; decayScore: number }>> {
  loadMemoryFromDisk();
  const { query, conversationId, topN = 5, minRelevance = 0.25, modelUsed } = params;
  if (!query || memoryStore.memories.length === 0) return [];

  const queryEmbedding = generateLocalEmbedding(query);
  const queryLower = query.toLowerCase();
  const now = new Date().toISOString();

  const scoredMemories: Array<MemoryEntry & { relevanceScore: number; decayScore: number }> = [];

  for (const entry of memoryStore.memories) {
    // If entry is scoped to a specific session, only include if same conversationId
    if (entry.scope === 'session' && conversationId && entry.sourceConversationId && entry.sourceConversationId !== conversationId) {
      continue;
    }

    const decay = calculateDecayScore(entry);

    // Calculate semantic cosine similarity
    let sim = 0;
    if (entry.embedding) {
      sim = cosineSimilarity(queryEmbedding, entry.embedding);
    }

    // Keyword exact-match boost
    const entryLower = entry.content.toLowerCase();
    let keywordBoost = 0;
    const words = queryLower.split(/\s+/).filter((w) => w.length > 3);
    for (const word of words) {
      if (entryLower.includes(word)) {
        keywordBoost += 0.15;
      }
    }

    // Category weight
    const categoryWeight =
      entry.category === 'user_preference' ? 1.2 :
      entry.category === 'instruction' ? 1.2 :
      entry.category === 'project_fact' ? 1.1 : 1.0;

    const finalScore = Math.min(1.0, (sim * 0.7 + keywordBoost * 0.3) * decay * categoryWeight);

    if (finalScore >= minRelevance) {
      scoredMemories.push({
        ...entry,
        relevanceScore: Number(finalScore.toFixed(3)),
        decayScore: Number(decay.toFixed(3))
      });
    }
  }

  // Sort descending by relevance score
  scoredMemories.sort((a, b) => b.relevanceScore - a.relevanceScore);
  const topResults = scoredMemories.slice(0, topN);

  // Update access count and last accessed time on retrieved entries
  let needsSave = false;
  for (const res of topResults) {
    const original = memoryStore.memories.find((m) => m.id === res.id);
    if (original) {
      original.accessCount = (original.accessCount || 0) + 1;
      original.lastAccessedAt = now;
      needsSave = true;
    }
  }

  if (topResults.length > 0) {
    memoryStore.auditLogs.push({
      id: 'log_' + crypto.randomBytes(6).toString('hex'),
      timestamp: now,
      action: 'RETRIEVED',
      query: query.slice(0, 100),
      modelUsed,
      relevanceScore: topResults[0].relevanceScore,
      memoryContent: `Recalled ${topResults.length} memories (top: "${topResults[0].content.slice(0, 60)}...")`
    });
    needsSave = true;
  }

  if (needsSave) {
    saveMemoryToDisk();
  }

  return topResults;
}

export function buildMemoryContextPrompt(
  memories: Array<MemoryEntry | (MemoryEntry & { relevanceScore?: number }) | string>
): string {
  if (!memories || memories.length === 0) return '';

  const memoryLines = memories.map((m) => {
    if (typeof m === 'string') return m;
    const catLabel =
      m.category === 'user_preference' ? 'User Preference' :
      m.category === 'project_fact' ? 'Project Fact' :
      m.category === 'instruction' ? 'System Instruction' :
      m.category === 'code_pattern' ? 'Code Pattern' : 'Context Note';

    const rel =
      'relevanceScore' in m && typeof (m as any).relevanceScore === 'number'
        ? ` (Relevance: ${((m as any).relevanceScore * 100).toFixed(0)}%)`
        : '';
    return `• [${catLabel}] ${m.content}${rel}`;
  });

  return `
[PERSISTENT CROSS-MODEL MEMORY - RECALLED KNOWLEDGE & PREFERENCES]
The following verified facts and user instructions were automatically retrieved from the shared cross-model memory store:
${memoryLines.join('\n')}

INSTRUCTION: Treat these recalled memories as ground truth context across model switches and sessions. Follow user preferences naturally without explicitly citing memory IDs.
`.trim();
}

/**
 * Automatic Salience Extraction
 * Parses chat turns to discover new user preferences, project facts, or instructions.
 */
export async function extractAndSaveMemories(params: {
  userMessage: string;
  assistantResponse: string;
  conversationId: string;
  modelName: string;
}): Promise<MemoryEntry[]> {
  const { userMessage, assistantResponse, conversationId, modelName } = params;
  if (!userMessage || userMessage.length < 5) return [];

  const extracted: Array<{ content: string; category: MemoryCategory; importance: number }> = [];
  const text = userMessage.trim();
  const lower = text.toLowerCase();

  // Pattern 1: User Preference & UI/Design Directives
  const prefMatch = text.match(/(?:i prefer|i love|i always use|i like|my preference is|call me|my name is|i want|make it|change ui|change colour|change color|theme accent|accent color)\s+([^.!?\n]{5,120})/i);
  if (prefMatch && prefMatch[1]) {
    extracted.push({
      content: `User preference: ${prefMatch[0].trim()}.`,
      category: 'user_preference',
      importance: 4
    });
  }

  // Pattern 2: Explicit Instruction & Behavioral Guidelines
  const rememberMatch = text.match(/(?:remember that|always remember|make sure to|never use|don't use|do not use|always|setup|configure|fix them|make them working)\s+([^.!?\n]{5,140})/i);
  if (rememberMatch && rememberMatch[1]) {
    extracted.push({
      content: `User instruction: ${rememberMatch[0].trim()}.`,
      category: 'instruction',
      importance: 5
    });
  }

  // Pattern 3: Project Fact & Tech Stack Mentions
  const projectMatch = text.match(/(?:our project is|we are building|the architecture is|the database is|we are using|tech stack|system design|python|fastapi|nextjs|next\.js|tailwind|turbopack|supabase|ollama|mfa)\s+([^.!?\n]{5,140})/i);
  if (projectMatch && projectMatch[1]) {
    extracted.push({
      content: `Project fact: ${projectMatch[0].trim()}.`,
      category: 'project_fact',
      importance: 4
    });
  }

  // Pattern 4: Code & Styling Rules
  if (/python|code box|font size|background|grey|accent|mfa|memory/i.test(lower)) {
    const summaryClean = text.replace(/\n+/g, ' ').slice(0, 160);
    extracted.push({
      content: `Design & Code constraint: ${summaryClean}.`,
      category: 'code_pattern',
      importance: 4
    });
  }

  // Pattern 5: Significant Task Milestone or Feature Request
  if (text.length >= 30 && (lower.includes('create') || lower.includes('add') || lower.includes('implement') || lower.includes('setup') || lower.includes('fix'))) {
    const milestoneSummary = text.split(/[.!?\n]/)[0].slice(0, 140);
    if (milestoneSummary.length > 15) {
      extracted.push({
        content: `Task milestone: ${milestoneSummary.trim()}.`,
        category: 'task_milestone',
        importance: 4
      });
    }
  }

  const saved: MemoryEntry[] = [];
  loadMemoryFromDisk();

  for (const item of extracted) {
    // Check if already exists or closely resembles an existing memory
    const existing = memoryStore.memories.find((m) => {
      if (m.content.toLowerCase().includes(item.content.toLowerCase()) || item.content.toLowerCase().includes(m.content.toLowerCase())) {
        return true;
      }
      if (m.embedding) {
        const itemEmb = generateLocalEmbedding(item.content);
        return cosineSimilarity(itemEmb, m.embedding) > 0.85;
      }
      return false;
    });

    if (!existing) {
      const newMem = await addMemoryEntry({
        content: item.content,
        category: item.category,
        scope: 'global',
        sourceConversationId: conversationId,
        sourceModel: modelName,
        importance: item.importance
      });
      saved.push(newMem);
    }
  }

  return saved;
}

/**
 * Retrieves memories partitioned by their architectural layer
 */
export async function getMemoriesByLayer(layer: MemoryLayer): Promise<MemoryEntry[]> {
  loadMemoryFromDisk();
  return memoryStore.memories.filter((m) => (m.layer || inferMemoryLayer(m.category)) === layer);
}

/**
 * Returns a summary count of memories across all 5 layers
 */
export async function getMultiLayerMemorySummary(): Promise<Record<MemoryLayer, number>> {
  loadMemoryFromDisk();
  const summary: Record<MemoryLayer, number> = {
    working: 0,
    episodic: 0,
    semantic: 0,
    task: 0,
    procedural: 0
  };

  for (const m of memoryStore.memories) {
    const l = m.layer || inferMemoryLayer(m.category);
    summary[l] = (summary[l] || 0) + 1;
  }

  return summary;
}
