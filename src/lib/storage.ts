import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  Workspace,
  Conversation,
  Message,
  Provider,
  ModelRecord,
  TokenUsageRecord,
  HardwareStatus,
  SystemStats,
  ScheduledTask,
  TaskState,
  AgentRun,
  ToolExecution,
  ArtifactRecord,
  UserAccount,
  SystemFeatureFlags,
  AuthSession
} from './types';
import { maskSecret, encryptSecret, decryptSecret } from './crypto';

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const effectiveSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, effectiveSalt, 100000, 64, 'sha512').toString('hex');
  return { hash, salt: effectiveSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const calculated = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return calculated === hash;
}

interface DatabaseSchema {
  workspaces: Workspace[];
  conversations: Conversation[];
  messages: Message[];
  providers: Provider[];
  models: ModelRecord[];
  usage: TokenUsageRecord[];
  auditLogs: Array<{ id: string; action: string; details: Record<string, unknown>; timestamp: string }>;
  settings: {
    activeWorkspaceId: string;
    isLocalOnly: boolean;
    isPrivacyMode: boolean;
    dailyBudgetLimit: number;
    monthlyBudgetLimit: number;
  };
  scheduledTasks?: ScheduledTask[];
  taskStates?: TaskState[];
  runs?: AgentRun[];
  toolExecutions?: ToolExecution[];
  artifacts?: ArtifactRecord[];
  users?: UserAccount[];
  featureFlags?: SystemFeatureFlags;
  sessions?: AuthSession[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'dedsec_db.json');

let cachedDb: DatabaseSchema | null = null;
let isReadOnlyFs = false;

// Ensure directory exists & read DB
function ensureDb(): DatabaseSchema {
  if (cachedDb && isReadOnlyFs) {
    return cachedDb;
  }

  // 1. Try to ensure DATA_DIR exists if writable
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (err: any) {
    if (err?.code === 'EROFS') {
      isReadOnlyFs = true;
    }
  }

  // 2. If DB file doesn't exist, create it or return initial data
  if (!fs.existsSync(DB_FILE)) {
    const initialData: DatabaseSchema = getInitialDatabase();
    if (!isReadOnlyFs) {
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
      } catch (err: any) {
        if (err?.code === 'EROFS') isReadOnlyFs = true;
      }
    }
    cachedDb = initialData;
    return initialData;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    let needsWrite = false;
    if (!Array.isArray(parsed.scheduledTasks)) {
      parsed.scheduledTasks = getDefaultScheduledTasks();
      needsWrite = true;
    }
    if (!Array.isArray(parsed.taskStates)) {
      parsed.taskStates = [];
      needsWrite = true;
    }
    if (!Array.isArray(parsed.runs)) {
      parsed.runs = [];
      needsWrite = true;
    }
    if (!Array.isArray(parsed.toolExecutions)) {
      parsed.toolExecutions = [];
      needsWrite = true;
    }
    if (!Array.isArray(parsed.artifacts)) {
      parsed.artifacts = [];
      needsWrite = true;
    }
    if (!Array.isArray(parsed.users)) {
      parsed.users = [];
      needsWrite = true;
    }
    if (!parsed.featureFlags) {
      parsed.featureFlags = {
        allowPublicRegistration: true,
        enableWebSearch: true,
        enableSandboxExecution: true,
        enableAutoRouting: true,
        enableSkillCatalog: true,
        enforcePrivacyMode: false,
        allowStandardUsersSystemKeys: true,
        defaultModelId: 'auto-agent',
        dailyGlobalTokenLimit: 10000000
      };
      needsWrite = true;
    }
    if (!Array.isArray(parsed.sessions)) {
      parsed.sessions = [];
      needsWrite = true;
    }

    // Auto-seed admin users (admin1410zx@gmail.com, itzzz.mani.rishi143y@gmail.com, techyash990@gmail.com)
    const adminEmails = ['admin1410zx@gmail.com', 'itzzz.mani.rishi143y@gmail.com', 'techyash990@gmail.com'];
    for (const aEmail of adminEmails) {
      let existingAdmin = parsed.users.find((u) => u.email.toLowerCase() === aEmail);
      if (!existingAdmin) {
        const { hash, salt } = hashPassword('AdminZX');
        existingAdmin = {
          id: `user-admin-${aEmail.split('@')[0]}`,
          email: aEmail,
          name: 'DedSec Super Admin',
          role: 'admin',
          passwordHash: hash,
          salt,
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        parsed.users.push(existingAdmin);
        needsWrite = true;
      } else {
        if (existingAdmin.role !== 'admin' || existingAdmin.status !== 'active') {
          existingAdmin.role = 'admin';
          existingAdmin.status = 'active';
          needsWrite = true;
        }
      }
    }

    // Claim / assign all current conversations to primary admin
    const defaultAdmin = parsed.users.find((u) => u.email.toLowerCase() === 'admin1410zx@gmail.com') || parsed.users.find((u) => u.role === 'admin');
    if (Array.isArray(parsed.conversations) && defaultAdmin) {
      for (const conv of parsed.conversations) {
        if (!conv.userId) {
          conv.userId = defaultAdmin.id;
          conv.userEmail = defaultAdmin.email;
          needsWrite = true;
        }
      }
    }

    // Ensure prov-lightning exists in providers
    if (Array.isArray(parsed.providers)) {
      let lProv = parsed.providers.find((p) => p.id === 'prov-lightning');
      if (!lProv) {
        lProv = {
          id: 'prov-lightning',
          name: 'Lightning AI Cloud Models',
          type: 'openai-compatible',
          baseUrl: 'https://lightning.ai/api/v1',
          apiKeyEnc: encryptSecret('ce5650db-ac1c-4459-b738-1d496b3c83fd'),
          isEnabled: true,
          isDefault: false,
          isLocal: false,
          status: 'ONLINE',
          lastChecked: new Date().toISOString()
        };
        parsed.providers.push(lProv);
        needsWrite = true;
      }

      // Ensure Lightning AI models exist in models list
      if (Array.isArray(parsed.models)) {
        const lightningModels: ModelRecord[] = [
          {
            id: 'lightning-deepseek-v4',
            providerId: 'prov-lightning',
            name: 'lightning-ai/deepseek-v4.1-flash',
            displayName: 'DeepSeek V4.1 Flash (Lightning AI)',
            isLocal: false,
            contextLength: 131072,
            parameters: 'DeepSeek Frontier',
            tags: ['lightning', 'deepseek', 'fast', 'cloud', '24/7'],
            description: 'Hosted on Lightning AI infrastructure. Always online with zero local compute needed.'
          },
          {
            id: 'lightning-qwen-27b',
            providerId: 'prov-lightning',
            name: 'lightning-ai/Qwen3.8-27B',
            displayName: 'Qwen 3.8 27B (Lightning AI Cloud)',
            isLocal: false,
            contextLength: 65536,
            parameters: '27B Cloud',
            tags: ['lightning', 'qwen', 'reasoning', 'cloud', '24/7'],
            description: 'Massive 27B Qwen model running directly on Lightning AI cloud endpoints 24/7.'
          },
          {
            id: 'lightning-gpt4o',
            providerId: 'prov-lightning',
            name: 'openai/gpt-4o',
            displayName: 'GPT-4o (via Lightning AI)',
            isLocal: false,
            contextLength: 128000,
            parameters: 'Cloud Frontier',
            tags: ['lightning', 'openai', 'flagship', '24/7', 'vision'],
            description: 'High-capability multi-modal model executed via your Lightning AI API account.'
          },
          {
            id: 'lightning-gemma4-31b',
            providerId: 'prov-lightning',
            name: 'lightning-ai/gemma-4-31B-it',
            displayName: 'Gemma 4 31B IT (Lightning AI)',
            isLocal: false,
            contextLength: 131072,
            parameters: '31B Cloud',
            tags: ['lightning', 'google', 'gemma', 'cloud', '24/7'],
            description: 'Google Gemma 4 31B instruction-tuned model. High quality open-weight model hosted on Lightning AI.'
          },
          {
            id: 'lightning-glm53',
            providerId: 'prov-lightning',
            name: 'lightning-ai/glm-5.3',
            displayName: 'GLM 5.3 (Lightning AI)',
            isLocal: false,
            contextLength: 131072,
            parameters: 'GLM Frontier',
            tags: ['lightning', 'glm', 'reasoning', 'cloud', '24/7'],
            description: 'GLM 5.3 frontier model — strong reasoning and multilingual performance via Lightning AI.'
          },
          {
            id: 'lightning-glm53-flash',
            providerId: 'prov-lightning',
            name: 'lightning-ai/glm-5.3-flash',
            displayName: 'GLM 5.3 Flash (Lightning AI)',
            isLocal: false,
            contextLength: 131072,
            parameters: 'GLM Fast',
            tags: ['lightning', 'glm', 'fast', 'cloud', '24/7'],
            description: 'GLM 5.3 Flash — optimized for speed. Faster variant of the GLM 5.3 model.'
          },
          {
            id: 'lightning-mimo-pro',
            providerId: 'prov-lightning',
            name: 'lightning-ai/mimo-v2.6-pro',
            displayName: 'MIMO v2.6 Pro (Lightning AI)',
            isLocal: false,
            contextLength: 65536,
            parameters: 'MIMO Pro',
            tags: ['lightning', 'mimo', 'cloud', '24/7'],
            description: 'MIMO v2.6 Pro multimodal model hosted on Lightning AI cloud.'
          }
        ];

        for (const lm of lightningModels) {
          const exists = parsed.models.some((m) => m.id === lm.id);
          if (!exists) {
            parsed.models.push(lm);
            needsWrite = true;
          }
        }
      }
    }

    cachedDb = parsed;

    if (needsWrite && !isReadOnlyFs) {
      writeDb(parsed);
    }
    return parsed;
  } catch (err) {
    console.error('Error reading DB, restoring default schema:', err);
    const initialData = getInitialDatabase();
    cachedDb = initialData;
    if (!isReadOnlyFs) {
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
      } catch (e: any) {
        if (e?.code === 'EROFS') isReadOnlyFs = true;
      }
    }
    return initialData;
  }
}

function writeDb(data: DatabaseSchema) {
  cachedDb = data;
  if (isReadOnlyFs) {
    return;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err: any) {
    if (err?.code === 'EROFS') {
      isReadOnlyFs = true;
      return;
    }
    try {
      const tempFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
      fs.copyFileSync(tempFile, DB_FILE);
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    } catch (fallbackErr: any) {
      if (fallbackErr?.code === 'EROFS') {
        isReadOnlyFs = true;
      } else {
        console.error('writeDb failed:', fallbackErr);
      }
    }
  }
}

export function getDefaultScheduledTasks(): ScheduledTask[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'task-daily-brief',
      title: 'Daily brief',
      description: 'Personalized daily briefing with updates about the topics that I care about most',
      prompt: 'Synthesize a high-impact daily briefing highlighting top advancements in AI, cybersecurity alerts, open-source innovations, and tech ecosystem developments today.',
      category: 'brief',
      icon: '🌅',
      interval: 'daily',
      scheduleLabel: 'Every day at 9:00 AM',
      enabled: true,
      timeOfDay: '09:00',
      topics: ['AI & LLM Breakthroughs', 'Cybersecurity & Zero-Days', 'Tech Stocks & Crypto', 'Open Source Tools'],
      useWebSearch: true,
      useMemory: true,
      outputStyle: 'executive_summary',
      executionCount: 0,
      notifyOnRun: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'task-email-monitor',
      title: 'Email monitor',
      description: 'Scan my emails and let me know anything that needs my attention',
      prompt: 'Review simulated incoming developer communications, priority triage alerts, repository notices, and summarize urgent items requiring action.',
      category: 'monitor',
      icon: '📬',
      interval: 'hourly',
      scheduleLabel: 'Every 1 hour',
      enabled: false,
      topics: ['Urgent Server Alerts', 'GitHub PRs & Issues', 'Security Notices', 'Billing & Cloud Invoices'],
      useWebSearch: false,
      useMemory: true,
      outputStyle: 'bullet_brief',
      executionCount: 0,
      notifyOnRun: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'task-weekend-read',
      title: 'Weekend long read',
      description: 'Every Saturday, find me an exceptional recent long read based on my interests',
      prompt: 'Discover and curate an exceptional, comprehensive long-form technical article or systems engineering paper on computer architecture, distributed models, or language runtimes.',
      category: 'reading',
      icon: '📖',
      interval: 'weekly',
      scheduleLabel: 'Every Saturday',
      enabled: false,
      timeOfDay: '09:00',
      topics: ['Distributed Systems', 'Neural Network Architecture', 'Compiler Design', 'Philosophy of Mind'],
      useWebSearch: true,
      useMemory: true,
      outputStyle: 'deep_dive',
      executionCount: 0,
      notifyOnRun: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'task-sale-monitor',
      title: 'Sale monitor',
      description: 'Watch my favorite stores and let me know when there\'s a good sale',
      prompt: 'Monitor active price drops, developer hardware discounts, GPU cloud pricing changes, and tech hardware deals.',
      category: 'monitor',
      icon: '🏷️',
      interval: 'daily',
      scheduleLabel: 'Every day at 12:00 PM',
      enabled: false,
      timeOfDay: '12:00',
      topics: ['GPU RTX 4090 / 5090', 'AWS & Modal Cloud Credits', 'Mechanical Keyboards', 'Developer Tech Deals'],
      useWebSearch: true,
      useMemory: true,
      outputStyle: 'bullet_brief',
      executionCount: 0,
      notifyOnRun: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'task-concert-alerts',
      title: 'Concert alerts',
      description: 'Let me know when artists I like announce concerts near me',
      prompt: 'Check tour schedules, local performance listings, developer conferences, and music events.',
      category: 'alerts',
      icon: '🎵',
      interval: 'weekly',
      scheduleLabel: 'Every Monday',
      enabled: false,
      timeOfDay: '10:00',
      topics: ['Electronic & Synthwave Tours', 'Tech Conferences & Hackathons', 'Local Indie Shows'],
      useWebSearch: true,
      useMemory: true,
      outputStyle: 'bullet_brief',
      executionCount: 0,
      notifyOnRun: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'task-weekend-ideas',
      title: 'Weekend ideas',
      description: 'Every Thursday, send me ideas for things to do nearby this weekend',
      prompt: 'Suggest 5 engaging, high-creativity weekend activities, coding experiments, hackathons, and local technology explorations.',
      category: 'alerts',
      icon: '🎉',
      interval: 'weekly',
      scheduleLabel: 'Every Thursday',
      enabled: false,
      timeOfDay: '18:00',
      topics: ['Weekend Coding Hackathons', 'Local Tech Meetups', 'Outdoor Hiking & Trails', 'Astronomy & Science Exhibitions'],
      useWebSearch: true,
      useMemory: true,
      outputStyle: 'bullet_brief',
      executionCount: 0,
      notifyOnRun: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'task-cve-monitor',
      title: 'Cyber threat & CVE monitor',
      description: 'Live CVE feeds & zero-day vulnerability alerts for active tech stack',
      prompt: 'Check recent vulnerability disclosures, CISA Known Exploited Vulnerabilities (KEV), and critical CVEs affecting Linux, Node.js, Python, and cloud infrastructure.',
      category: 'security',
      icon: '🛡️',
      interval: 'hourly',
      scheduleLabel: 'Every 6 hours',
      enabled: true,
      topics: ['Linux Kernel CVEs', 'Node.js / Next.js Advisories', 'Active Directory Exploits', 'Cloud Infrastructure Security'],
      useWebSearch: true,
      useMemory: true,
      outputStyle: 'executive_summary',
      executionCount: 0,
      notifyOnRun: true,
      createdAt: now,
      updatedAt: now
    }
  ];
}

function getInitialDatabase(): DatabaseSchema {
  const defaultWorkspaces: Workspace[] = [
    {
      id: 'ws-general',
      name: 'General Intelligence',
      slug: 'general',
      description: 'Multi-model reasoning, creative analysis, and fast Q&A.',
      mode: 'CHAT',
      isLocalOnly: false,
      securityScope: { level: 'EDUCATIONAL' },
      systemPrompt: 'You are DEDSEC AI, a world-class local-first AI assistant with deep analytical and problem-solving capabilities.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'ws-coding',
      name: 'Coding Studio',
      slug: 'coding',
      description: 'Full-stack software engineering, architecture, debugging, and patch generation.',
      mode: 'CODING',
      isLocalOnly: false,
      securityScope: { level: 'EDUCATIONAL' },
      systemPrompt: 'You are DEDSEC Coder, an expert software architect and systems programmer. Provide clean, secure, type-safe code with modular design and proper error handling.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'ws-security-lab',
      name: 'Security Lab',
      slug: 'security-lab',
      description: 'Authorized security research, CTF challenge analysis, secure code auditing, vulnerability explanation, and detection engineering.',
      mode: 'SECURITY_LAB',
      isLocalOnly: true,
      securityScope: {
        level: 'AUTHORIZED_LAB',
        target: 'localhost / CTF Range',
        authorizationNotes: 'User-confirmed authorized research environment'
      },
      systemPrompt: 'You are DEDSEC Security Specialist, a defensive security researcher and CTF solver. Provide deep technical explanations, safe laboratory proof-of-concepts, detection rules (Sigma/YARA), and secure coding practices for authorized research environments.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ];

  const defaultProviders: Provider[] = [
    {
      id: 'prov-ollama',
      name: 'Ollama Local Engine',
      type: 'ollama',
      baseUrl: 'http://127.0.0.1:11434',
      isEnabled: true,
      isDefault: true,
      isLocal: true,
      status: 'OFFLINE',
      lastChecked: new Date().toISOString()
    },
    {
      id: 'prov-llamacpp',
      name: 'llama.cpp Local Server',
      type: 'llamacpp',
      baseUrl: 'http://127.0.0.1:8080',
      isEnabled: true,
      isDefault: false,
      isLocal: true,
      status: 'OFFLINE',
      lastChecked: new Date().toISOString()
    },
    {
      id: 'prov-openai',
      name: 'OpenAI API',
      type: 'openai-compatible',
      baseUrl: 'https://api.openai.com/v1',
      isEnabled: false,
      isDefault: false,
      isLocal: false,
      status: 'UNTESTED'
    },
    {
      id: 'prov-groq',
      name: 'Groq Cloud (Fast LPU)',
      type: 'openai-compatible',
      baseUrl: 'https://api.groq.com/openai/v1',
      isEnabled: false,
      isDefault: false,
      isLocal: false,
      status: 'UNTESTED'
    },
    {
      id: 'prov-openrouter',
      name: 'OpenRouter Aggregator',
      type: 'openrouter',
      baseUrl: 'https://openrouter.ai/api/v1',
      isEnabled: false,
      isDefault: false,
      isLocal: false,
      status: 'UNTESTED'
    },
    {
      id: 'prov-litellm',
      name: 'LiteLLM Proxy Gateway',
      type: 'litellm',
      baseUrl: 'http://127.0.0.1:4000',
      isEnabled: false,
      isDefault: false,
      isLocal: true,
      status: 'OFFLINE'
    },
    {
      id: 'prov-gemini',
      name: 'Google AI Studio (Gemini)',
      type: 'openai-compatible',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      apiKeyEnc: encryptSecret('AQ.Ab8RN6I5bo_fonHvtWwPzJMnxfmyIqg2NOBpgeFerbGd15IFjg'),
      isEnabled: true,
      isDefault: false,
      isLocal: false,
      status: 'ONLINE',
      lastChecked: new Date().toISOString()
    },
    {
      id: 'prov-lightning',
      name: 'Lightning AI Cloud Models',
      type: 'openai-compatible',
      baseUrl: 'https://lightning.ai/api/v1',
      apiKeyEnc: encryptSecret('ce5650db-ac1c-4459-b738-1d496b3c83fd'),
      isEnabled: true,
      isDefault: false,
      isLocal: false,
      status: 'ONLINE',
      lastChecked: new Date().toISOString()
    }
  ];

  const defaultModels: ModelRecord[] = [
    {
      id: 'gemini-3.6-flash',
      providerId: 'prov-gemini',
      name: 'gemini-3.6-flash',
      displayName: 'Gemini 3.6 Flash',
      isLocal: false,
      contextLength: 1048576,
      parameters: 'Frontier Multimodal',
      tags: ['google', 'gemini', 'vision', 'coding', 'recommended', 'ultra-fast'],
      description: 'Google next-gen high-speed multimodal reasoning model with 1M token context window.'
    },
    {
      id: 'gemini-3.5-flash-lite',
      providerId: 'prov-gemini',
      name: 'gemini-3.5-flash-lite',
      displayName: 'Gemini 3.5 Flash Lite',
      isLocal: false,
      contextLength: 1048576,
      parameters: 'Lightweight Frontier',
      tags: ['google', 'gemini', 'fast', 'low-latency'],
      description: 'Ultra-low latency model engineered for cost efficiency and instant replies.'
    },
    {
      id: 'gemini-flash-latest',
      providerId: 'prov-gemini',
      name: 'gemini-flash-latest',
      displayName: 'Gemini Flash Latest',
      isLocal: false,
      contextLength: 1048576,
      parameters: 'Gemini Flash',
      tags: ['google', 'gemini', 'vision', 'general'],
      description: 'Latest production release of Google Gemini Flash.'
    },
    {
      id: 'gemini-pro-latest',
      providerId: 'prov-gemini',
      name: 'gemini-pro-latest',
      displayName: 'Gemini Pro Latest',
      isLocal: false,
      contextLength: 2097152,
      parameters: 'Deep Reasoning',
      tags: ['google', 'gemini', 'reasoning', 'complex-analysis'],
      description: 'Google most capable model for highly complex reasoning, math, and multi-file codebases.'
    },
    {
      id: 'qwen2.5-coder:7b',
      providerId: 'prov-ollama',
      name: 'qwen2.5-coder:7b',
      displayName: 'Qwen 2.5 Coder 7B',
      isLocal: true,
      contextLength: 32768,
      parameters: '7B',
      quantization: 'Q4_K_M',
      vramRequiredMb: 4600,
      ramRequiredMb: 8192,
      isLoaded: false,
      tokensPerSec: 65,
      tags: ['coding', 'recommended', 'fast'],
      description: 'Exceptional coding and defensive scripting model optimized for local inference.'
    },
    {
      id: 'llama3.2:3b',
      providerId: 'prov-ollama',
      name: 'llama3.2:3b',
      displayName: 'Llama 3.2 3B Instruct',
      isLocal: true,
      contextLength: 131072,
      parameters: '3B',
      quantization: 'Q4_K_M',
      vramRequiredMb: 2400,
      ramRequiredMb: 4096,
      isLoaded: false,
      tokensPerSec: 92,
      tags: ['general', 'lightweight', 'low-vram'],
      description: 'Ultra-fast, compact model with massive context window.'
    },
    {
      id: 'deepseek-r1:7b',
      providerId: 'prov-ollama',
      name: 'deepseek-r1:7b',
      displayName: 'DeepSeek R1 Distill 7B',
      isLocal: true,
      contextLength: 32768,
      parameters: '7B',
      quantization: 'Q4_K_M',
      vramRequiredMb: 4900,
      ramRequiredMb: 8192,
      isLoaded: false,
      tokensPerSec: 54,
      tags: ['reasoning', 'math', 'security'],
      description: 'Advanced reasoning and step-by-step problem solver.'
    },
    {
      id: 'qwen3.8-27b-uncensored',
      providerId: 'prov-ollama',
      name: 'qwen3.8-27b-uncensored',
      displayName: 'Qwen3.8 27B Uncensored (HauhauCS MTP)',
      isLocal: true,
      contextLength: 32768,
      parameters: '27B',
      quantization: 'Q4_K_M',
      vramRequiredMb: 15700,
      ramRequiredMb: 18000,
      isLoaded: false,
      tokensPerSec: 35,
      tags: ['uncensored', 'mtp', 'speculative-decoding', 'multimodal', 'flagship'],
      description: 'HauhauCS FastMTP 27B aggressive uncensored model with zero-refusal behavior.'
    },
    {
      id: 'lightning-deepseek-v4',
      providerId: 'prov-lightning',
      name: 'lightning-ai/deepseek-v4.1-flash',
      displayName: 'DeepSeek V4.1 Flash (Lightning AI)',
      isLocal: false,
      contextLength: 131072,
      parameters: 'DeepSeek Frontier',
      tags: ['lightning', 'deepseek', 'fast', 'cloud', '24/7'],
      description: 'Hosted on Lightning AI infrastructure. Always online with zero local compute needed.'
    },
    {
      id: 'lightning-qwen-27b',
      providerId: 'prov-lightning',
      name: 'lightning-ai/Qwen3.8-27B',
      displayName: 'Qwen 3.8 27B (Lightning AI Cloud)',
      isLocal: false,
      contextLength: 65536,
      parameters: '27B Cloud',
      tags: ['lightning', 'qwen', 'reasoning', 'cloud', '24/7'],
      description: 'Massive 27B Qwen model running directly on Lightning AI cloud endpoints 24/7.'
    },
    {
      id: 'lightning-gpt4o',
      providerId: 'prov-lightning',
      name: 'openai/gpt-4o',
      displayName: 'GPT-4o (via Lightning AI)',
      isLocal: false,
      contextLength: 128000,
      parameters: 'Cloud Frontier',
      tags: ['lightning', 'openai', 'flagship', '24/7', 'vision'],
      description: 'High-capability multi-modal model executed via your Lightning AI API account.'
    },
    {
      id: 'lightning-gemma4-31b',
      providerId: 'prov-lightning',
      name: 'lightning-ai/gemma-4-31B-it',
      displayName: 'Gemma 4 31B IT (Lightning AI)',
      isLocal: false,
      contextLength: 131072,
      parameters: '31B Cloud',
      tags: ['lightning', 'google', 'gemma', 'cloud', '24/7'],
      description: 'Google Gemma 4 31B instruction-tuned model hosted on Lightning AI.'
    },
    {
      id: 'lightning-glm53',
      providerId: 'prov-lightning',
      name: 'lightning-ai/glm-5.3',
      displayName: 'GLM 5.3 (Lightning AI)',
      isLocal: false,
      contextLength: 131072,
      parameters: 'GLM Frontier',
      tags: ['lightning', 'glm', 'reasoning', 'cloud', '24/7'],
      description: 'GLM 5.3 frontier model — strong reasoning and multilingual performance via Lightning AI.'
    },
    {
      id: 'lightning-glm53-flash',
      providerId: 'prov-lightning',
      name: 'lightning-ai/glm-5.3-flash',
      displayName: 'GLM 5.3 Flash (Lightning AI)',
      isLocal: false,
      contextLength: 131072,
      parameters: 'GLM Fast',
      tags: ['lightning', 'glm', 'fast', 'cloud', '24/7'],
      description: 'GLM 5.3 Flash — optimized for speed via Lightning AI.'
    },
    {
      id: 'lightning-mimo-pro',
      providerId: 'prov-lightning',
      name: 'lightning-ai/mimo-v2.6-pro',
      displayName: 'MIMO v2.6 Pro (Lightning AI)',
      isLocal: false,
      contextLength: 65536,
      parameters: 'MIMO Pro',
      tags: ['lightning', 'mimo', 'cloud', '24/7'],
      description: 'MIMO v2.6 Pro multimodal model hosted on Lightning AI cloud.'
    },
    {
      id: 'gpt-4o',
      providerId: 'prov-openai',
      name: 'gpt-4o',
      displayName: 'GPT-4o (Omni)',
      isLocal: false,
      contextLength: 128000,
      parameters: 'Cloud Frontier',
      tags: ['cloud', 'flagship', 'vision'],
      description: 'High-capability multi-modal cloud model.'
    },
    {
      id: 'llama-3.3-70b-versatile',
      providerId: 'prov-groq',
      name: 'llama-3.3-70b-versatile',
      displayName: 'Llama 3.3 70B (Groq)',
      isLocal: false,
      contextLength: 128000,
      parameters: '70B',
      tags: ['cloud', 'fast', 'high-iq'],
      description: 'Extreme-speed 70B model hosted on Groq LPU inference.'
    }
  ];

  const defaultConversation: Conversation = {
    id: 'conv-welcome',
    title: 'Welcome to DEDSEC AI Workspace',
    workspaceId: 'ws-general',
    pinned: true,
    favorite: false,
    archived: false,
    activeModelId: 'qwen2.5-coder:7b',
    activeProviderId: 'prov-ollama',
    temperature: 0.2,
    contextLimit: 32768,
    maxTokens: 4096,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const welcomeMessages: Message[] = [
    {
      id: 'msg-welcome-user',
      conversationId: 'conv-welcome',
      role: 'user',
      content: 'What is DEDSEC AI Workspace and what can I do here?',
      createdAt: new Date(Date.now() - 60000).toISOString()
    },
    {
      id: 'msg-welcome-asst',
      conversationId: 'conv-welcome',
      role: 'assistant',
      content: `# Welcome to DEDSEC AI WORKSPACE
*"One interface. Every model. Local-first intelligence."*

DEDSEC is an enterprise-grade, dark-graphite workstation that unifies your **local models** (Ollama, llama.cpp, vLLM) and **cloud providers** (OpenAI, Groq, Anthropic, OpenRouter) into a unified workstation.

### Key Capabilities

1. **Local-First & Offline Resilience**:
   - Run inference privately on your machine with zero data leakage.
   - Built-in one-click **LOCAL ONLY** and **PRIVACY MODE** switches.

2. **Security Lab & CTF Engineering**:
   - Specialized workspace for authorized vulnerability analysis, CTF challenge solving, C/Assembly bug inspection, YARA/Sigma detection rule generation, and log triage.
   - Guarded by a contextual **Security Policy Engine** that permits deep technical and defensive work without arbitrary refusal bot behavior.

3. **Intelligent Model Routing**:
   - Automatic routing based on query complexity: sends coding queries to coding specialists, fast queries to lightweight models, and private tasks strictly to local hardware.

4. **Omni-Tool Sandbox & Live Telemetry**:
   - Sandboxed execution, live token & context meter, and real-time CPU/RAM/VRAM hardware telemetry.

Press \`Ctrl+K\` (or \`Cmd+K\`) anytime to open the Command Palette, or choose a model from the top bar to start!`,
      reasoning: 'System initialized. Formatted welcome briefing highlighting local privacy, security lab capabilities, model switching, and key controls.',
      modelUsed: 'qwen2.5-coder:7b',
      providerUsed: 'prov-ollama',
      inputTokens: 18,
      outputTokens: 312,
      latencyMs: 420,
      tokensPerSec: 74.2,
      createdAt: new Date().toISOString()
    }
  ];

  return {
    workspaces: defaultWorkspaces,
    conversations: [defaultConversation],
    messages: welcomeMessages,
    providers: defaultProviders,
    models: defaultModels,
    usage: [],
    auditLogs: [
      {
        id: 'audit-init',
        action: 'SYSTEM_INITIALIZE',
        details: { version: '1.0.0', mode: 'LOCAL_FIRST' },
        timestamp: new Date().toISOString()
      }
    ],
    settings: {
      activeWorkspaceId: 'ws-general',
      isLocalOnly: true,
      isPrivacyMode: true,
      dailyBudgetLimit: 5.0,
      monthlyBudgetLimit: 50.0
    },
    scheduledTasks: getDefaultScheduledTasks(),
    users: [
      {
        id: 'user-admin-1410',
        email: 'admin1410zx@gmail.com',
        name: 'DedSec Super Admin',
        role: 'admin',
        passwordHash: hashPassword('AdminZX').hash,
        salt: hashPassword('AdminZX').salt,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ],
    featureFlags: {
      allowPublicRegistration: true,
      enableWebSearch: true,
      enableSandboxExecution: true,
      enableAutoRouting: true,
      enableSkillCatalog: true,
      enforcePrivacyMode: false,
      allowStandardUsersSystemKeys: true,
      defaultModelId: 'auto-agent',
      dailyGlobalTokenLimit: 10000000
    },
    sessions: []
  };
}

export const db = {
  getWorkspaces(): Workspace[] {
    return ensureDb().workspaces;
  },

  getWorkspace(id: string): Workspace | undefined {
    return ensureDb().workspaces.find((w) => w.id === id || w.slug === id);
  },

  createWorkspace(workspace: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>): Workspace {
    const data = ensureDb();
    const newWs: Workspace = {
      ...workspace,
      id: `ws-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    data.workspaces.push(newWs);
    writeDb(data);
    return newWs;
  },

  getConversations(workspaceId?: string): Conversation[] {
    const data = ensureDb();
    let list = data.conversations;
    if (workspaceId) {
      list = list.filter((c) => c.workspaceId === workspaceId);
    }
    // Return sorted by updated desc, pinned first
    return list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  },

  getConversation(id: string): (Conversation & { messages: Message[] }) | null {
    const data = ensureDb();
    let conv = data.conversations.find((c) => c.id === id);
    const messages = data.messages
      .filter((m) => m.conversationId === id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    if (!conv) {
      if (id && (id.startsWith('conv-') || messages.length > 0)) {
        const firstUserMsg = messages.find((m) => m.role === 'user');
        const title = firstUserMsg
          ? firstUserMsg.content.slice(0, 36) + (firstUserMsg.content.length > 36 ? '...' : '')
          : 'New Conversation';

        conv = {
          id,
          title,
          workspaceId: 'ws-general',
          pinned: false,
          favorite: false,
          archived: false,
          activeModelId: 'gemma-4-e2b',
          activeProviderId: 'prov-llamacpp',
          temperature: 0.2,
          contextLimit: 8192,
          maxTokens: 4096,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        data.conversations.unshift(conv);
        writeDb(data);
      } else {
        return null;
      }
    }
    return { ...conv, messages };
  },

  createConversation(params: {
    workspaceId: string;
    title?: string;
    activeModelId?: string;
    activeProviderId?: string;
    userId?: string;
    userEmail?: string;
  }): Conversation {
    const data = ensureDb();
    const newConv: Conversation = {
      id: `conv-${Date.now()}`,
      title: params.title || 'New Conversation',
      workspaceId: params.workspaceId || 'ws-general',
      pinned: false,
      favorite: false,
      archived: false,
      activeModelId: params.activeModelId || 'gemma-4-e2b',
      activeProviderId: params.activeProviderId || 'prov-llamacpp',
      temperature: 0.2,
      contextLimit: 8192,
      maxTokens: 4096,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      userId: params.userId,
      userEmail: params.userEmail
    };
    data.conversations.unshift(newConv);
    writeDb(data);
    return newConv;
  },

  getMessages(conversationId?: string): Message[] {
    const data = ensureDb();
    if (!conversationId) return data.messages || [];
    return (data.messages || []).filter((m) => m.conversationId === conversationId);
  },

  updateConversation(id: string, updates: Partial<Conversation>): Conversation | null {
    const data = ensureDb();
    const idx = data.conversations.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    data.conversations[idx] = {
      ...data.conversations[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeDb(data);
    return data.conversations[idx];
  },

  deleteConversation(id: string): boolean {
    const data = ensureDb();
    data.conversations = data.conversations.filter((c) => c.id !== id);
    data.messages = data.messages.filter((m) => m.conversationId !== id);
    writeDb(data);
    return true;
  },

  addMessage(message: Omit<Message, 'id' | 'createdAt'>): Message {
    const data = ensureDb();
    const newMsg: Message = {
      ...message,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    data.messages.push(newMsg);

    // Update conversation timestamp or auto-create if missing
    let conv = data.conversations.find((c) => c.id === message.conversationId);
    if (!conv) {
      conv = {
        id: message.conversationId,
        title: message.role === 'user'
          ? (message.content.slice(0, 36) + (message.content.length > 36 ? '...' : ''))
          : 'New Conversation',
        workspaceId: 'ws-general',
        pinned: false,
        favorite: false,
        archived: false,
        activeModelId: message.modelUsed || 'gemma-4-e2b',
        activeProviderId: 'prov-llamacpp',
        temperature: 0.2,
        contextLimit: 8192,
        maxTokens: 4096,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      data.conversations.unshift(conv);
    } else {
      conv.updatedAt = new Date().toISOString();
      if (conv.title === 'New Conversation' && message.role === 'user') {
        conv.title = message.content.slice(0, 36) + (message.content.length > 36 ? '...' : '');
      }
    }

    writeDb(data);
    return newMsg;
  },

  getProviders(): Provider[] {
    const data = ensureDb();
    return data.providers.map((p) => ({
      ...p,
      apiKeyMasked: p.apiKeyEnc ? maskSecret(p.apiKeyEnc) : undefined,
      apiKeyEnc: undefined, // Never leak encrypted cipher to client
    }));
  },

  getRawProvider(id: string): Provider | undefined {
    return ensureDb().providers.find((p) => p.id === id);
  },

  updateProvider(id: string, updates: Partial<Provider>): Provider | null {
    const data = ensureDb();
    const idx = data.providers.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    data.providers[idx] = { ...data.providers[idx], ...updates };
    writeDb(data);
    return data.providers[idx];
  },

  addOrUpdateProvider(provider: Provider): Provider {
    const data = ensureDb();
    const idx = data.providers.findIndex((p) => p.id === provider.id);
    if (idx >= 0) {
      data.providers[idx] = { ...data.providers[idx], ...provider };
      writeDb(data);
      return data.providers[idx];
    } else {
      data.providers.push(provider);
      writeDb(data);
      return provider;
    }
  },

  deleteProvider(id: string): boolean {
    const data = ensureDb();
    data.providers = data.providers.filter((p) => p.id !== id);
    writeDb(data);
    return true;
  },

  getModels(): ModelRecord[] {
    return ensureDb().models;
  },

  getUserModels(userId: string): ModelRecord[] {
    const data = ensureDb();
    return (data.models || []).filter((m) => m.userId === userId);
  },

  addOrUpdateModel(model: ModelRecord): ModelRecord {
    const data = ensureDb();
    const idx = data.models.findIndex((m) => m.id === model.id && (m.userId || '') === (model.userId || ''));
    if (idx >= 0) {
      data.models[idx] = { ...data.models[idx], ...model };
    } else {
      data.models.push(model);
    }
    writeDb(data);
    return model;
  },

  addOrUpdateModels(models: ModelRecord[]): void {
    if (!models.length) return;
    const data = ensureDb();
    for (const model of models) {
      const idx = data.models.findIndex((m) => m.id === model.id && (m.userId || '') === (model.userId || ''));
      if (idx >= 0) {
        data.models[idx] = { ...data.models[idx], ...model };
      } else {
        data.models.push(model);
      }
    }
    writeDb(data);
  },

  removeModel(modelId: string, userId?: string): boolean {
    const data = ensureDb();
    data.models = data.models.filter((m) => !(m.id === modelId && (userId ? m.userId === userId : !m.userId)));
    writeDb(data);
    return true;
  },

  removeUserModels(userId: string, providerId?: string): void {
    const data = ensureDb();
    if (!Array.isArray(data.models)) return;
    data.models = data.models.filter((m) => {
      if (m.userId !== userId) return true;
      if (providerId && m.providerId !== providerId) return true;
      return false;
    });
    writeDb(data);
  },

  recordUsage(record: Omit<TokenUsageRecord, 'id' | 'createdAt'>): TokenUsageRecord {
    const data = ensureDb();
    const newRecord: TokenUsageRecord = {
      ...record,
      id: `use-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    data.usage.push(newRecord);
    writeDb(data);
    return newRecord;
  },

  getUsageSummary(): {
    todayTokens: number;
    todayCost: number;
    monthlyTokens: number;
    monthlyCost: number;
    records: TokenUsageRecord[];
  } {
    const data = ensureDb();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthStr = now.toISOString().slice(0, 7);

    let todayTokens = 0;
    let todayCost = 0;
    let monthlyTokens = 0;
    let monthlyCost = 0;

    for (const u of data.usage) {
      if (u.createdAt.startsWith(monthStr)) {
        monthlyTokens += u.totalTokens;
        monthlyCost += u.estimatedCost;
      }
      if (u.createdAt.startsWith(todayStr)) {
        todayTokens += u.totalTokens;
        todayCost += u.estimatedCost;
      }
    }

    return {
      todayTokens,
      todayCost: Number(todayCost.toFixed(4)),
      monthlyTokens,
      monthlyCost: Number(monthlyCost.toFixed(4)),
      records: data.usage.slice(-50).reverse(),
    };
  },

  getAllUsage(): TokenUsageRecord[] {
    return ensureDb().usage || [];
  },

  getSettings() {
    return ensureDb().settings;
  },

  updateSettings(settings: Partial<DatabaseSchema['settings']>) {
    const data = ensureDb();
    data.settings = { ...data.settings, ...settings };
    writeDb(data);
    return data.settings;
  },

  addAuditLog(action: string, details: Record<string, unknown>) {
    const data = ensureDb();
    data.auditLogs.push({
      id: `audit-${Date.now()}`,
      action,
      details,
      timestamp: new Date().toISOString(),
    });
    if (data.auditLogs.length > 500) {
      data.auditLogs = data.auditLogs.slice(-500);
    }
    writeDb(data);
  },

  getScheduledTasks(): ScheduledTask[] {
    const data = ensureDb();
    if (!Array.isArray(data.scheduledTasks) || data.scheduledTasks.length === 0) {
      data.scheduledTasks = getDefaultScheduledTasks();
      writeDb(data);
    } else {
      // Backfill topics for default tasks if missing
      const defaults = getDefaultScheduledTasks();
      let updated = false;
      data.scheduledTasks = data.scheduledTasks.map(task => {
        if (!Array.isArray(task.topics) || task.topics.length === 0) {
          const matchingDefault = defaults.find(d => d.id === task.id || d.title.toLowerCase() === task.title.toLowerCase());
          if (matchingDefault && matchingDefault.topics) {
            updated = true;
            return {
              ...task,
              topics: matchingDefault.topics,
              timeOfDay: task.timeOfDay || matchingDefault.timeOfDay,
              useWebSearch: task.useWebSearch !== undefined ? task.useWebSearch : matchingDefault.useWebSearch,
              useMemory: task.useMemory !== undefined ? task.useMemory : matchingDefault.useMemory,
              outputStyle: task.outputStyle || matchingDefault.outputStyle
            };
          }
        }
        return task;
      });
      if (updated) {
        writeDb(data);
      }
    }
    return data.scheduledTasks;
  },

  getScheduledTask(id: string): ScheduledTask | null {
    const tasks = this.getScheduledTasks();
    return tasks.find(t => t.id === id) || null;
  },

  saveScheduledTask(taskData: Partial<ScheduledTask> & { title: string }): ScheduledTask {
    const data = ensureDb();
    if (!Array.isArray(data.scheduledTasks)) {
      data.scheduledTasks = getDefaultScheduledTasks();
    }
    const now = new Date().toISOString();
    if (taskData.id) {
      const idx = data.scheduledTasks.findIndex(t => t.id === taskData.id);
      if (idx >= 0) {
        data.scheduledTasks[idx] = {
          ...data.scheduledTasks[idx],
          ...taskData,
          updatedAt: now
        };
        writeDb(data);
        return data.scheduledTasks[idx];
      }
    }

    const newTask: ScheduledTask = {
      id: taskData.id || `task-${Date.now()}`,
      title: taskData.title,
      description: taskData.description || taskData.title,
      prompt: taskData.prompt || taskData.title,
      category: taskData.category || 'custom',
      icon: taskData.icon || '⚡',
      interval: taskData.interval || 'daily',
      scheduleLabel: taskData.scheduleLabel || 'Daily',
      enabled: taskData.enabled !== undefined ? taskData.enabled : true,
      modelId: taskData.modelId,
      topics: taskData.topics || [],
      timeOfDay: taskData.timeOfDay,
      useWebSearch: taskData.useWebSearch !== undefined ? taskData.useWebSearch : true,
      useMemory: taskData.useMemory !== undefined ? taskData.useMemory : true,
      outputStyle: taskData.outputStyle || 'executive_summary',
      executionCount: 0,
      notifyOnRun: taskData.notifyOnRun !== undefined ? taskData.notifyOnRun : true,
      createdAt: now,
      updatedAt: now
    };
    data.scheduledTasks.unshift(newTask);
    writeDb(data);
    return newTask;
  },

  toggleScheduledTask(id: string, enabled?: boolean): ScheduledTask | null {
    const data = ensureDb();
    if (!Array.isArray(data.scheduledTasks)) {
      data.scheduledTasks = getDefaultScheduledTasks();
    }
    const task = data.scheduledTasks.find(t => t.id === id);
    if (!task) return null;
    task.enabled = enabled !== undefined ? enabled : !task.enabled;
    task.updatedAt = new Date().toISOString();
    writeDb(data);
    return task;
  },

  deleteScheduledTask(id: string): boolean {
    const data = ensureDb();
    if (!Array.isArray(data.scheduledTasks)) return false;
    const initialLen = data.scheduledTasks.length;
    data.scheduledTasks = data.scheduledTasks.filter(t => t.id !== id);
    if (data.scheduledTasks.length !== initialLen) {
      writeDb(data);
      return true;
    }
    return false;
  },

  updateScheduledTaskRun(id: string, result: string, status: 'success' | 'failed'): ScheduledTask | null {
    const data = ensureDb();
    if (!Array.isArray(data.scheduledTasks)) return null;
    const task = data.scheduledTasks.find(t => t.id === id);
    if (!task) return null;
    const now = new Date();
    task.lastRunAt = now.toISOString();
    task.lastRunResult = result;
    task.lastRunStatus = status;
    task.executionCount = (task.executionCount || 0) + 1;
    task.updatedAt = now.toISOString();

    let nextDate = new Date(now);
    if (task.interval === 'hourly') {
      nextDate.setHours(nextDate.getHours() + 1);
    } else if (task.interval === 'weekly') {
      nextDate.setDate(nextDate.getDate() + 7);
    } else {
      nextDate.setDate(nextDate.getDate() + 1);
    }
    task.nextRunAt = nextDate.toISOString();

    writeDb(data);
    return task;
  },

  // --- Task State Management ---
  getTaskState(conversationId: string): TaskState | undefined {
    const data = ensureDb();
    if (!Array.isArray(data.taskStates)) return undefined;
    return data.taskStates.find((t) => t.conversationId === conversationId);
  },

  saveTaskState(taskState: TaskState): TaskState {
    const data = ensureDb();
    if (!Array.isArray(data.taskStates)) data.taskStates = [];
    const index = data.taskStates.findIndex((t) => t.conversationId === taskState.conversationId);
    taskState.updatedAt = new Date().toISOString();
    if (index >= 0) {
      data.taskStates[index] = taskState;
    } else {
      data.taskStates.push(taskState);
    }
    writeDb(data);
    return taskState;
  },

  // --- Agent Runs Management ---
  getRuns(conversationId?: string): AgentRun[] {
    const data = ensureDb();
    if (!Array.isArray(data.runs)) return [];
    if (!conversationId) return data.runs;
    return data.runs.filter((r) => r.conversationId === conversationId);
  },

  getRun(runId: string): AgentRun | undefined {
    const data = ensureDb();
    if (!Array.isArray(data.runs)) return undefined;
    return data.runs.find((r) => r.id === runId);
  },

  addRun(run: AgentRun): AgentRun {
    const data = ensureDb();
    if (!Array.isArray(data.runs)) data.runs = [];
    data.runs.push(run);
    writeDb(data);
    return run;
  },

  updateRun(id: string, updates: Partial<AgentRun>): AgentRun | undefined {
    const data = ensureDb();
    if (!Array.isArray(data.runs)) return undefined;
    const run = data.runs.find((r) => r.id === id);
    if (!run) return undefined;
    Object.assign(run, updates);
    writeDb(data);
    return run;
  },

  // --- Tool Executions Management ---
  getToolExecutions(runId?: string): ToolExecution[] {
    const data = ensureDb();
    if (!Array.isArray(data.toolExecutions)) return [];
    if (!runId) return data.toolExecutions;
    return data.toolExecutions.filter((te) => te.runId === runId);
  },

  addToolExecution(execution: ToolExecution): ToolExecution {
    const data = ensureDb();
    if (!Array.isArray(data.toolExecutions)) data.toolExecutions = [];
    data.toolExecutions.push(execution);
    writeDb(data);
    return execution;
  },

  updateToolExecution(id: string, updates: Partial<ToolExecution>): ToolExecution | undefined {
    const data = ensureDb();
    if (!Array.isArray(data.toolExecutions)) return undefined;
    const item = data.toolExecutions.find((te) => te.id === id);
    if (!item) return undefined;
    Object.assign(item, updates);
    writeDb(data);
    return item;
  },

  // --- Artifacts Management ---
  getArtifacts(conversationId?: string): ArtifactRecord[] {
    const data = ensureDb();
    if (!Array.isArray(data.artifacts)) return [];
    if (!conversationId) return data.artifacts;
    return data.artifacts.filter((a) => a.conversationId === conversationId);
  },

  getArtifact(id: string): ArtifactRecord | undefined {
    const data = ensureDb();
    if (!Array.isArray(data.artifacts)) return undefined;
    return data.artifacts.find((a) => a.id === id);
  },

  addArtifact(artifact: Omit<ArtifactRecord, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): ArtifactRecord {
    const data = ensureDb();
    if (!Array.isArray(data.artifacts)) data.artifacts = [];
    const fullRecord: ArtifactRecord = {
      ...artifact,
      id: artifact.id || `art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: artifact.createdAt || new Date().toISOString()
    };
    data.artifacts.push(fullRecord);
    writeDb(data);
    return fullRecord;
  },

  // --- User & Authentication Management ---
  getUsers(): UserAccount[] {
    const data = ensureDb();
    return data.users || [];
  },

  getUserById(id: string): UserAccount | undefined {
    const data = ensureDb();
    return (data.users || []).find((u) => u.id === id);
  },

  getUserByEmail(email: string): UserAccount | undefined {
    const data = ensureDb();
    const clean = email.trim().toLowerCase();
    return (data.users || []).find((u) => u.email.toLowerCase() === clean);
  },

  addOrUpdateUser(user: UserAccount): UserAccount {
    const data = ensureDb();
    if (!Array.isArray(data.users)) data.users = [];
    const index = data.users.findIndex((u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase());
    user.updatedAt = new Date().toISOString();
    if (index >= 0) {
      data.users[index] = { ...data.users[index], ...user };
    } else {
      data.users.push(user);
    }
    writeDb(data);
    return user;
  },

  deleteUser(id: string): boolean {
    const data = ensureDb();
    if (!Array.isArray(data.users)) return false;
    const initialLen = data.users.length;
    data.users = data.users.filter((u) => u.id !== id);
    if (data.users.length !== initialLen) {
      // Also remove any active sessions for this user
      if (Array.isArray(data.sessions)) {
        data.sessions = data.sessions.filter((s) => s.userId !== id);
      }
      writeDb(data);
      return true;
    }
    return false;
  },

  getUserCustomApiKey(userId: string, providerId: string): string | undefined {
    const user = this.getUserById(userId);
    if (!user || !user.customApiKeys) return undefined;
    const enc = user.customApiKeys[providerId];
    if (!enc) return undefined;
    try {
      return decryptSecret(enc);
    } catch {
      return undefined;
    }
  },

  setUserCustomApiKey(userId: string, providerId: string, apiKey: string): void {
    const user = this.getUserById(userId);
    if (!user) return;
    if (!user.customApiKeys) user.customApiKeys = {};
    user.customApiKeys[providerId] = encryptSecret(apiKey.trim());
    this.addOrUpdateUser(user);
  },

  removeUserCustomApiKey(userId: string, providerId: string): void {
    const user = this.getUserById(userId);
    if (!user || !user.customApiKeys) return;
    delete user.customApiKeys[providerId];
    this.addOrUpdateUser(user);
    this.removeUserModels(userId, providerId);
  },

  // --- Feature Flags Management ---
  getFeatureFlags(): SystemFeatureFlags {
    const data = ensureDb();
    const flags = data.featureFlags || {
      allowPublicRegistration: true,
      enableWebSearch: true,
      enableSandboxExecution: true,
      enableAutoRouting: true,
      enableSkillCatalog: true,
      enforcePrivacyMode: false,
      defaultModelId: 'auto-agent',
      dailyGlobalTokenLimit: 10000000,
      allowStandardUsersSystemKeys: false
    };
    if (flags.allowStandardUsersSystemKeys === undefined) {
      flags.allowStandardUsersSystemKeys = false;
    }
    return flags;
  },

  updateFeatureFlags(updates: Partial<SystemFeatureFlags>): SystemFeatureFlags {
    const data = ensureDb();
    const current = this.getFeatureFlags();
    const updated = { ...current, ...updates };
    data.featureFlags = updated;
    writeDb(data);
    return updated;
  },

  // --- Session Management ---
  saveSession(session: AuthSession): void {
    const data = ensureDb();
    if (!Array.isArray(data.sessions)) data.sessions = [];
    // Remove expired or existing session with same token
    const now = new Date().toISOString();
    data.sessions = data.sessions.filter((s) => s.token !== session.token && s.expiresAt > now);
    data.sessions.push(session);
    writeDb(data);
  },

  getSession(token: string): AuthSession | undefined {
    const data = ensureDb();
    if (!Array.isArray(data.sessions)) return undefined;
    const now = new Date().toISOString();
    const found = data.sessions.find((s) => s.token === token);
    if (!found) return undefined;
    if (found.expiresAt < now) {
      // Expired
      data.sessions = data.sessions.filter((s) => s.token !== token);
      writeDb(data);
      return undefined;
    }
    return found;
  },

  deleteSession(token: string): void {
    const data = ensureDb();
    if (!Array.isArray(data.sessions)) return;
    data.sessions = data.sessions.filter((s) => s.token !== token);
    writeDb(data);
  },

  getUserConversations(userId?: string, isAdmin = false): Conversation[] {
    const data = ensureDb();
    if (isAdmin || !userId) {
      return data.conversations;
    }
    return data.conversations.filter((c) => c.userId === userId);
  }
};
