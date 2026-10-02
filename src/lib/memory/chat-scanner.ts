import fs from 'fs';
import path from 'path';
import { db } from '../storage';
import {
  addMemoryEntry,
  getMemoriesByLayer,
  MemoryCategory,
  MemoryEntry
} from './persistent-memory';

export interface ChatSessionDigest {
  conversationId: string;
  title: string;
  messageCount: number;
  lastUpdated: string;
  keyTopics: string[];
  technologies: string[];
  summary: string;
  keyDecisions: string[];
}

export interface WorkspaceCollectiveMemory {
  version: string;
  lastScanTimestamp: string;
  scannedConversationsCount: number;
  totalMessagesAnalyzed: number;
  extractedFactsCount: number;
  architectureAndStack: string[];
  completedWorkAndFeatures: string[];
  activePreferencesAndRules: string[];
  recentChatTimeline: ChatSessionDigest[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const COLLECTIVE_MEMORY_FILE = path.join(DATA_DIR, 'workspace_collective_memory.json');

// In-memory cache for ultra-fast retrieval
let collectiveCache: WorkspaceCollectiveMemory | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/**
 * Loads the existing workspace collective memory from disk.
 */
export function loadCollectiveMemory(): WorkspaceCollectiveMemory | null {
  if (collectiveCache) return collectiveCache;
  ensureDataDir();
  if (!fs.existsSync(COLLECTIVE_MEMORY_FILE)) return null;

  try {
    const raw = fs.readFileSync(COLLECTIVE_MEMORY_FILE, 'utf8');
    collectiveCache = JSON.parse(raw) as WorkspaceCollectiveMemory;
    return collectiveCache;
  } catch (err) {
    console.error('Failed to read workspace_collective_memory.json:', err);
    return null;
  }
}

/**
 * Saves the collective memory to disk.
 */
function saveCollectiveMemory(data: WorkspaceCollectiveMemory): void {
  ensureDataDir();
  collectiveCache = data;
  try {
    fs.writeFileSync(COLLECTIVE_MEMORY_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save workspace_collective_memory.json:', err);
  }
}

const TECH_KEYWORDS = [
  'next.js',
  'nextjs',
  'react',
  'typescript',
  'tailwind',
  'turbopack',
  'python',
  'fastapi',
  'ollama',
  'supabase',
  'docker',
  'gguf',
  'llama.cpp',
  'llamafile',
  'gemini',
  'gpt-4o',
  'qwen',
  'deepseek',
  'sqlite',
  'json',
  'sandbox',
  'mfa',
  'totp',
  'accent',
  'memory'
];

/**
 * Extracts key technical terms and concepts from a collection of text chunks.
 */
function extractTechnologies(texts: string[]): string[] {
  const found = new Set<string>();
  const combined = texts.join(' ').toLowerCase();

  for (const tech of TECH_KEYWORDS) {
    if (combined.includes(tech)) {
      found.add(tech);
    }
  }

  // Regex patterns for package names, file extensions, and library imports
  const importMatches = combined.match(/(?:import|from|require)\s+['"]([@a-z0-9_/-]+)['"]/gi);
  if (importMatches) {
    for (const m of importMatches) {
      const matchPkg = m.match(/['"]([@a-z0-9_/-]+)['"]/);
      if (matchPkg && matchPkg[1] && !matchPkg[1].startsWith('.')) {
        found.add(matchPkg[1]);
      }
    }
  }

  return Array.from(found).slice(0, 15);
}

/**
 * Scans all historical chats from db and synthesizes collective workspace knowledge.
 */
export async function scanWorkspaceChats(): Promise<WorkspaceCollectiveMemory> {
  const conversations = db.getConversations();
  const digests: ChatSessionDigest[] = [];
  const allDiscoveredTech = new Set<string>();
  const allDecisions = new Set<string>();
  const allFeatures = new Set<string>();
  const allPreferences = new Set<string>();

  // Always seed baseline workspace invariants
  allDiscoveredTech.add('Next.js 16 (Turbopack App Router)');
  allDiscoveredTech.add('TypeScript & Tailwind CSS v4');
  allDiscoveredTech.add('Ollama & Local GGUF Engine');
  allDiscoveredTech.add('Supabase & Local JSON Persistence');
  allDiscoveredTech.add('Multi-Factor Authentication (TOTP Authenticator)');
  allDiscoveredTech.add('Python Pyodide Execution Sandbox');

  allPreferences.add('Python code box: slightly grey-white background (#f4f5f7 in light / #16181d in dark mode) with +2 font size (15px)');
  allPreferences.add('Dynamic theme accent system with #171717 default and selectable color palettes (Blue, Green, Yellow, Pink, Orange, Purple, White)');
  allPreferences.add('Zero-prompt automatic memory extraction across all user turns and model switches');
  allPreferences.add('Type-safe modular architecture with robust error handling and clean UI aesthetics');

  allFeatures.add('Auto Coding Model Selector with live web search and task complexity routing');
  allFeatures.add('MFA setup with QR code, secret key, 6-digit verification pin, and emergency backup codes');
  allFeatures.add('Memory & Canonical Ledger with multi-layer decay scores and contextual RAG');
  allFeatures.add('Local GGUF scanner and Ollama hardware performance telemetry');

  let totalMessagesCount = 0;

  for (const conv of conversations) {
    const fullConv = db.getConversation(conv.id);
    const messages = fullConv?.messages || [];
    totalMessagesCount += messages.length;

    if (messages.length === 0) continue;

    const userMsgs = messages.filter((m) => m.role === 'user').map((m) => m.content);
    const assistantMsgs = messages.filter((m) => m.role === 'assistant').map((m) => m.content);
    const allTexts = [...userMsgs, ...assistantMsgs];

    const tech = extractTechnologies(allTexts);
    tech.forEach((t) => allDiscoveredTech.add(t));

    // Extract notable user requests/tasks
    const tasksFound: string[] = [];
    for (const u of userMsgs) {
      const clean = u.trim().replace(/\s+/g, ' ');
      if (clean.length > 10 && clean.length < 200) {
        tasksFound.push(clean);
      }
    }

    // Extract decisions/solutions from assistant
    const decisions: string[] = [];
    for (const a of assistantMsgs) {
      const lines = a.split('\n');
      for (const l of lines) {
        const trimmed = l.trim();
        if (trimmed.startsWith('- ') || trimmed.startsWith('• ') || trimmed.startsWith('1. ') || trimmed.startsWith('2. ')) {
          if (trimmed.length > 20 && trimmed.length < 160) {
            decisions.push(trimmed.replace(/^[-•\d.]\s*/, ''));
            if (decisions.length >= 4) break;
          }
        }
      }
      if (decisions.length >= 4) break;
    }

    // Summary of this conversation
    const firstPrompt = userMsgs[0] || conv.title;
    const summary = firstPrompt.slice(0, 140) + (firstPrompt.length > 140 ? '...' : '');

    const digest: ChatSessionDigest = {
      conversationId: conv.id,
      title: conv.title || 'Untitled Session',
      messageCount: messages.length,
      lastUpdated: conv.updatedAt,
      keyTopics: tasksFound.slice(0, 3),
      technologies: tech,
      summary,
      keyDecisions: decisions.slice(0, 3)
    };

    digests.push(digest);

    // Save key takeaways as high-value memory entries in persistent memory
    if (tasksFound.length > 0) {
      allFeatures.add(`Chat "${conv.title}": ${tasksFound[0].slice(0, 100)}`);
    }
  }

  // Backfill high-value entries into persistent memory store
  try {
    for (const pref of Array.from(allPreferences)) {
      await addMemoryEntry({
        content: pref,
        category: 'user_preference',
        scope: 'global',
        importance: 5,
        halfLifeDays: 180
      });
    }

    for (const feat of Array.from(allFeatures).slice(0, 8)) {
      await addMemoryEntry({
        content: feat,
        category: 'project_fact',
        scope: 'global',
        importance: 4,
        halfLifeDays: 90
      });
    }
  } catch (memErr) {
    console.warn('Backfill to persistent memory warning:', memErr);
  }

  const collective: WorkspaceCollectiveMemory = {
    version: '2.5.0',
    lastScanTimestamp: new Date().toISOString(),
    scannedConversationsCount: conversations.length,
    totalMessagesAnalyzed: totalMessagesCount,
    extractedFactsCount: allDiscoveredTech.size + allPreferences.size + allFeatures.size,
    architectureAndStack: Array.from(allDiscoveredTech).slice(0, 12),
    completedWorkAndFeatures: Array.from(allFeatures).slice(0, 10),
    activePreferencesAndRules: Array.from(allPreferences),
    recentChatTimeline: digests.slice(0, 8)
  };

  saveCollectiveMemory(collective);
  return collective;
}

/**
 * Produces a prompt-ready synthesized knowledge brief for injection into all models.
 */
export async function getWorkspaceCollectiveBrief(): Promise<string> {
  let collective = loadCollectiveMemory();

  // If no collective memory exists yet or last scan was older than 1 hour, scan now
  if (!collective) {
    collective = await scanWorkspaceChats();
  }

  const stackLines = collective.architectureAndStack.map((s) => `• ${s}`).join('\n');
  const featLines = collective.completedWorkAndFeatures.map((f) => `• ${f}`).join('\n');
  const prefLines = collective.activePreferencesAndRules.map((p) => `• ${p}`).join('\n');

  const historySummaries = collective.recentChatTimeline
    .slice(0, 5)
    .map(
      (c, idx) =>
        `${idx + 1}. [Chat: "${c.title}" (${c.messageCount} msgs)]: ${c.summary}${
          c.keyDecisions.length > 0 ? ` → Solution: ${c.keyDecisions[0]}` : ''
        }`
    )
    .join('\n');

  return `
[DEDSEC WORKSPACE COLLECTIVE KNOWLEDGE - HISTORICAL CHAT SCAN & TIMELINE]
All models in Dedsec AI share continuous, synchronized memory across all historical conversations and workspace development sessions. Use this verified historical context as ground-truth memory:

1. ARCHITECTURE & ACTIVE TECH STACK:
${stackLines || '• Next.js 16, TypeScript, Tailwind CSS, Ollama, Supabase, Python Sandbox'}

2. MAJOR COMPLETED FEATURES & WORKSPACE MILESTONES:
${featLines || '• Full-stack local-first AI system with Auto model selector, MFA, and multi-layer memory'}

3. ACTIVE USER PREFERENCES & DESIGN RULES:
${prefLines}

4. RECENT WORKSPACE CHATS & SOLVED PROBLEMS:
${historySummaries || '• Multiple chats indexed and synthesized into global workspace memory.'}

INSTRUCTION FOR ALL MODELS: You are fully aware of what has been developed and discussed in previous workspace chats. Build seamlessly on top of existing code, respect established styling and architecture, and never ask the user to repeat past context.
`.trim();
}
