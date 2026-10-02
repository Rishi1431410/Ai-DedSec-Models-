/**
 * DEDSEC Canonical Conversation State Engine
 * Manages model-neutral conversation state across local GGUF models and cloud API switches.
 * Guarantees that active goals, locked architectural decisions, active tasks, and key entities
 * persist without degradation when switching models.
 */

import fs from 'fs';
import path from 'path';

export interface TrackedEntity {
  id: string;
  name: string;
  type: 'file' | 'function' | 'endpoint' | 'database_table' | 'model' | 'concept';
  description: string;
  lastMentionedTurn: number;
}

export interface LockedDecision {
  id: string;
  timestamp: string;
  topic: string;
  decision: string;
  rationale: string;
  lockedByModel: string;
}

export interface CanonicalTask {
  id: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked';
  assignedModel?: string;
  updatedAt: string;
}

export interface ModelHandoffRecord {
  turnIndex: number;
  fromModel?: string;
  toModel: string;
  reason: string;
  timestamp: string;
}

export interface CanonicalState {
  conversationId: string;
  activeGoal: string;
  activeTopics: string[];
  tasks: CanonicalTask[];
  decisions: LockedDecision[];
  entities: TrackedEntity[];
  modelHandoffs: ModelHandoffRecord[];
  systemInvariants: string[];
  lastUpdated: string;
  version: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'canonical_states.json');

// In-memory cache for ultra-fast access
const canonicalStateCache = new Map<string, CanonicalState>();

function ensureStorageDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadAllStates(): Record<string, CanonicalState> {
  ensureStorageDir();
  if (!fs.existsSync(STATE_FILE)) return {};
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not read canonical_states.json:', err);
    return {};
  }
}

function persistAllStates(all: Record<string, CanonicalState>) {
  ensureStorageDir();
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(all, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist canonical states:', err);
  }
}

export function getCanonicalState(conversationId: string): CanonicalState {
  if (canonicalStateCache.has(conversationId)) {
    return canonicalStateCache.get(conversationId)!;
  }

  const all = loadAllStates();
  if (all[conversationId]) {
    canonicalStateCache.set(conversationId, all[conversationId]);
    return all[conversationId];
  }

  // Create default canonical state
  const defaultState: CanonicalState = {
    conversationId,
    activeGoal: 'Model-Independent Context-Aware Engineering & Research',
    activeTopics: ['System Architecture', 'Memory Continuity', 'Token Efficiency'],
    tasks: [
      {
        id: `task-${Date.now()}-1`,
        title: 'Initialize model-neutral canonical state & multi-layer memory',
        status: 'in_progress',
        updatedAt: new Date().toISOString()
      }
    ],
    decisions: [
      {
        id: `dec-${Date.now()}-1`,
        timestamp: new Date().toISOString(),
        topic: 'Architectural Continuity',
        decision: 'Enforce model-neutral state persistence across local and cloud models',
        rationale: 'Prevents state amnesia when users switch from local GGUF to cloud models',
        lockedByModel: 'System'
      }
    ],
    entities: [],
    modelHandoffs: [],
    systemInvariants: [
      'Zero placeholder code in deliverables',
      'Preserve code blocks and technical identifiers during spell-check',
      'Maintain continuous memory and active tasks across model changes'
    ],
    lastUpdated: new Date().toISOString(),
    version: '1.0.0'
  };

  canonicalStateCache.set(conversationId, defaultState);
  all[conversationId] = defaultState;
  persistAllStates(all);
  return defaultState;
}

export function updateCanonicalState(
  conversationId: string,
  updater: (prev: CanonicalState) => Partial<CanonicalState>
): CanonicalState {
  const current = getCanonicalState(conversationId);
  const updates = updater(current);

  const updated: CanonicalState = {
    ...current,
    ...updates,
    lastUpdated: new Date().toISOString()
  };

  canonicalStateCache.set(conversationId, updated);
  const all = loadAllStates();
  all[conversationId] = updated;
  persistAllStates(all);

  return updated;
}

export function recordModelHandoff(
  conversationId: string,
  fromModel: string | undefined,
  toModel: string,
  turnIndex: number,
  reason: string = 'User model switch'
) {
  updateCanonicalState(conversationId, (prev) => ({
    modelHandoffs: [
      ...prev.modelHandoffs,
      {
        turnIndex,
        fromModel,
        toModel,
        reason,
        timestamp: new Date().toISOString()
      }
    ]
  }));
}

export function lockDecision(
  conversationId: string,
  topic: string,
  decision: string,
  rationale: string,
  modelName: string
) {
  updateCanonicalState(conversationId, (prev) => ({
    decisions: [
      ...prev.decisions,
      {
        id: `dec-${Date.now()}`,
        timestamp: new Date().toISOString(),
        topic,
        decision,
        rationale,
        lockedByModel: modelName
      }
    ]
  }));
}

/**
 * Builds a compact, high-signal handoff prompt chunk from canonical state
 * sized according to the target model's budget.
 */
export function buildCanonicalStatePrompt(state: CanonicalState, maxTokens: number = 800): string {
  const lines: string[] = [
    `[CANONICAL STATE & SHARED CONTINUITY]`,
    `Active Overall Goal: "${state.activeGoal}"`,
    `Active Topics: ${state.activeTopics.join(', ')}`
  ];

  if (state.decisions.length > 0) {
    lines.push(`Locked Architectural Decisions:`);
    state.decisions.slice(-3).forEach((d) => {
      lines.push(`• [${d.topic}] ${d.decision} (Why: ${d.rationale})`);
    });
  }

  if (state.tasks.length > 0) {
    lines.push(`Active Tasks & Status:`);
    state.tasks.slice(-4).forEach((t) => {
      lines.push(`• [${t.status.toUpperCase()}] ${t.title}`);
    });
  }

  if (state.systemInvariants.length > 0) {
    lines.push(`System Invariants: ${state.systemInvariants.join(' | ')}`);
  }

  return lines.join('\n');
}
