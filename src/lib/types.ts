export type WorkspaceMode = 'CHAT' | 'CODING' | 'SECURITY_LAB' | 'MULTI_MODEL';

export type SecurityScopeLevel = 'EDUCATIONAL' | 'AUTHORIZED_LAB' | 'AUTHORIZED_INTERNAL' | 'RESTRICTED';

export interface SecurityScope {
  level: SecurityScopeLevel;
  target?: string;
  authorizationNotes?: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  mode: WorkspaceMode;
  isLocalOnly: boolean;
  securityScope: SecurityScope;
  systemPrompt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description?: string;
  targetScope?: string;
  systemPrompt?: string;
  createdAt: string;
}

export interface ToolCall {
  id: string;
  tool: string;
  args: Record<string, unknown>;
}

export interface ToolResult {
  toolCallId: string;
  tool: string;
  stdout?: string;
  stderr?: string;
  exitCode?: number;
  data?: unknown;
  output?: unknown;
  success?: boolean;
  summary?: string;
  sources?: SourceItem[];
  followUps?: string[];
  isArtifact?: boolean;
  artifactData?: Record<string, unknown>;
}

export interface SourceItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  breadcrumb: string;
  publisher?: string;
  date?: string;
  snippet: string;
  retrievedAt?: string;
  confidence?: number;
  sourceType?: 'official' | 'wiki' | 'news' | 'community' | 'guide' | 'general';
  favicon?: string;
}

export interface ThinkingStep {
  id: string;
  title: string;
  detail?: string;
  status: 'pending' | 'active' | 'completed';
  timestamp?: string;
}

export type SystemMode = 'single' | 'battle' | 'agent' | 'coop';

export interface BattleParticipant {
  modelId: string;
  modelName: string;
  providerName?: string;
  content: string;
  reasoning?: string;
  latencyMs?: number;
  tokensPerSec?: number;
  isStreaming?: boolean;
}

export interface EnsembleSubTask {
  title: string;
  assignedModel: string;
  specialty: string;
  output?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  reasoning?: string;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
  modelUsed?: string;
  providerUsed?: string;
  inputTokens?: number;
  outputTokens?: number;
  images?: string[];
  latencyMs?: number;
  tokensPerSec?: number;
  createdAt: string;
  sources?: SourceItem[];
  searchQuery?: string;
  thinkingSummary?: string;
  thinkingSteps?: ThinkingStep[];
  followUps?: string[];
  mode?: SystemMode;
  battle?: {
    modelA: BattleParticipant;
    modelB: BattleParticipant;
  };
  ensemble?: {
    subTasks: EnsembleSubTask[];
    synthesisModel: string;
  };
  skillsUsed?: string[];
  toolsUsed?: string[];
  modelIssue?: {
    modelId: string;
    modelName: string;
    issueType: 'malformed_output' | 'rate_limit' | 'error' | 'context_length' | 'unavailable';
    suggestedModelId?: string;
    suggestedModelName?: string;
    message?: string;
  };
}

export interface Conversation {
  id: string;
  title: string;
  workspaceId: string;
  pinned: boolean;
  favorite: boolean;
  archived: boolean;
  activeModelId: string;
  activeProviderId: string;
  systemPrompt?: string;
  temperature?: number;
  contextLimit?: number;
  maxTokens?: number;
  systemMode?: SystemMode;
  battleModelAId?: string;
  battleModelBId?: string;
  createdAt: string;
  updatedAt: string;
  messages?: Message[];
  userId?: string;
  userEmail?: string;
}

export type ProviderType = 'ollama' | 'llamacpp' | 'openai-compatible' | 'anthropic' | 'groq' | 'openrouter' | 'litellm' | 'custom';

export interface Provider {
  id: string;
  name: string;
  type: ProviderType;
  baseUrl: string;
  apiKeyEnc?: string;
  apiKeyMasked?: string;
  isEnabled: boolean;
  isDefault: boolean;
  isLocal: boolean;
  lastChecked?: string;
  status: 'ONLINE' | 'OFFLINE' | 'UNTESTED';
  latencyMs?: number;
  modelsCount?: number;
  tokensUsed?: number;
  promptTokensUsed?: number;
  completionTokensUsed?: number;
  requestCount?: number;
  models?: Array<{
    id: string;
    name: string;
    displayName?: string;
    contextLength?: number;
    parameters?: string;
    isLoaded?: boolean;
    isCode?: boolean;
    isReasoning?: boolean;
  }>;
}

export const AUTO_MODEL_ID = 'auto-agent';

export interface ModelRecord {
  id: string;
  providerId: string;
  providerName?: string;
  userId?: string; // Tenant-isolated BYOK ownership: if set, belongs to this specific user's API key
  name: string;
  displayName: string;
  isLocal: boolean;
  contextLength: number;
  isAuto?: boolean;
  parameters?: string; // e.g. "7B", "14B", "70B"
  quantization?: string; // e.g. "Q4_K_M", "Q8_0", "FP16"
  vramRequiredMb?: number;
  ramRequiredMb?: number;
  isLoaded?: boolean;
  supportsVision?: boolean;
  mmprojFile?: string;
  isAvailable?: boolean;
  availabilityReason?: string;
  isFree?: boolean;
  isReasoning?: boolean;
  isCode?: boolean;
  isFast?: boolean;
  isLongContext?: boolean;
  latencyAvgMs?: number;
  tokensPerSec?: number;
  tags?: string[];
  description?: string;
}

export interface TokenUsageRecord {
  id: string;
  conversationId?: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  estimatedCost: number;
  status: 'SUCCESS' | 'RATE_LIMIT' | 'ERROR';
  createdAt: string;
}

export interface HardwareStatus {
  platform: string;
  cpuModel: string;
  cpuCores: number;
  cpuUsagePercent: number;
  totalRamMb: number;
  usedRamMb: number;
  freeRamMb: number;
  gpuName?: string;
  totalVramMb?: number;
  usedVramMb?: number;
  gpuTempC?: number;
  ollamaOnline: boolean;
  ollamaVersion?: string;
  loadedLocalModels: string[];
}

export interface SystemStats {
  hardware: HardwareStatus;
  todayTokens: number;
  todayCost: number;
  monthlyTokens: number;
  monthlyCost: number;
  activeLocalMode: boolean;
  activePrivacyMode: boolean;
}

export interface PolicyEvaluationResult {
  allowed: boolean;
  classification: 'EDUCATIONAL' | 'DEFENSIVE' | 'LAB_CTF' | 'RESTRICTED_ATTACK' | 'EDUCATIONAL_EXPLOIT_ANALYSIS';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'BLOCKED';
  reason: string;
  suggestedDefensiveReframing?: string;
  educationalContextDirective?: string;
}

export type SSEEvent =
  | { type: 'status'; data: { state: string; detail?: string } }
  | { type: 'reasoning'; data: { text: string } }
  | { type: 'thinking_step'; data: { summary: string; step?: ThinkingStep } }
  | { type: 'search_sources'; data: { query: string; sources: SourceItem[]; followUps?: string[] } }
  | { type: 'delta'; data: { text: string } }
  | { type: 'tool_call'; data: ToolCall }
  | { type: 'tool_start'; data: { toolCallId: string; toolName: string; input: Record<string, unknown> } }
  | { type: 'tool_result'; data: ToolResult }
  | { type: 'task_update'; data: TaskState }
  | { type: 'artifact'; data: ArtifactRecord }
  | { type: 'usage'; data: { inputTokens: number; outputTokens: number; totalTokens: number; latencyMs: number; tokensPerSec: number; cost: number } }
  | { type: 'done'; data: { messageId: string; finishReason: string; modelUsed?: string; modelDisplayName?: string; providerUsed?: string; providerName?: string; runId?: string } }
  | { type: 'error'; data: { message: string; code?: string } }
  // Battle Mode events (dual-model side-by-side)
  | { type: 'battle_a_delta'; data: { text: string; modelName: string } }
  | { type: 'battle_b_delta'; data: { text: string; modelName: string } }
  | { type: 'battle_a_done'; data: { modelName: string; latencyMs: number; tokensPerSec: number } }
  | { type: 'battle_b_done'; data: { modelName: string; latencyMs: number; tokensPerSec: number } }
  // Co-op Ensemble events (task decomposition)
  | { type: 'ensemble_subtask'; data: { index: number; title: string; assignedModel: string; status: 'started' | 'streaming' | 'done'; delta?: string } }
  | { type: 'ensemble_synthesis'; data: { text: string } }
  // Skills and Model Health events
  | { type: 'skills_active'; data: { skills: string[]; tools: string[] } }
  | { type: 'model_issue'; data: { modelId: string; modelName: string; issueType: 'malformed_output' | 'rate_limit' | 'error' | 'context_length' | 'unavailable'; suggestedModelId?: string; suggestedModelName?: string; message?: string } };

export interface DetectedModel {
  id: string;
  displayName: string;
  providerId: string;
  providerName: string;
  contextLength: number;
  tags: string[];
  description?: string;
  isVision: boolean;
  isCoding: boolean;
  isReasoning: boolean;
}

export interface ScheduledTask {
  id: string;
  title: string;
  description: string;
  prompt: string;
  category: 'brief' | 'monitor' | 'reading' | 'alerts' | 'security' | 'custom';
  icon: string;
  interval: 'hourly' | 'daily' | 'weekly' | 'custom';
  scheduleLabel: string;
  enabled: boolean;
  topics?: string[];
  timeOfDay?: string;
  useWebSearch?: boolean;
  useMemory?: boolean;
  outputStyle?: 'bullet_brief' | 'executive_summary' | 'deep_dive';
  modelId?: string;
  lastRunAt?: string;
  lastRunStatus?: 'success' | 'failed' | 'running';
  lastRunResult?: string;
  nextRunAt?: string;
  executionCount: number;
  notifyOnRun: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduledPreset {
  id: string;
  title: string;
  description: string;
  prompt: string;
  category: ScheduledTask['category'];
  icon: string;
  defaultSchedule: string;
  interval: ScheduledTask['interval'];
  defaultTopics?: string[];
  placeholderTopics?: string;
  topicSuggestions?: string[];
}

export interface TaskPlanStep {
  id: string;
  title: string;
  status: 'pending' | 'running' | 'blocked' | 'completed';
  dependencies?: string[];
}

export interface TaskDecision {
  id: string;
  decision: string;
  reason?: string;
  lockedByModel?: string;
  timestamp?: string;
}

export interface TaskArtifactSnippet {
  id: string;
  name: string;
  type?: string;
  path?: string;
  description?: string;
  summary?: string;
}

export interface TaskToolResultSummary {
  toolName: string;
  summary: string;
  timestamp: string;
}

export interface TaskState {
  id: string; // taskId
  taskId?: string;
  conversationId: string;
  objective: string;
  currentGoal: string;
  currentStep?: {
    id: string;
    description: string;
    status: 'pending' | 'running' | 'blocked' | 'completed';
  };
  plan: TaskPlanStep[];
  completedWork: string[];
  pendingWork: string[];
  decisions: TaskDecision[];
  constraints: string[];
  activeSkills: string[];
  activeTools: string[];
  artifacts: TaskArtifactSnippet[];
  importantToolResults: TaskToolResultSummary[];
  errors: Array<{
    message: string;
    resolution?: string;
  }>;
  verificationStatus?: string;
  preferredModel?: string;
  preferredProvider?: string;
  fallbackModels?: string[];
  updatedAt: string;
}

export interface AgentRun {
  id: string;
  conversationId: string;
  taskId?: string;
  initiatingMessageId?: string;
  assistantMessageId?: string;
  selectedModelId: string;
  resolvedModelId: string;
  selectedMode: 'auto' | 'manual';
  provider: string;
  status: 'queued' | 'running' | 'waiting_for_tool' | 'streaming' | 'completed' | 'failed' | 'cancelled';
  attemptNumber: number;
  routingDecision?: Record<string, unknown>;
  contextManifest?: Record<string, unknown>;
  tokenUsage?: { inputTokens: number; outputTokens: number; totalTokens: number };
  costEstimate?: number;
  latencyMs?: number;
  failure?: { message: string; code?: string };
  startedAt: string;
  completedAt?: string;
}

export interface ToolExecution {
  id: string;
  runId: string;
  conversationId: string;
  toolName: string;
  status: 'proposed' | 'running' | 'completed' | 'failed' | 'denied' | 'timed_out';
  arguments: Record<string, unknown>;
  result?: unknown;
  resultSummary?: string;
  error?: string;
  durationMs?: number;
  createdAt: string;
  completedAt?: string;
}

export interface ArtifactRecord {
  id: string;
  conversationId: string;
  runId?: string;
  name: string;
  type: 'code' | 'log' | 'report' | 'file' | 'diff' | 'data';
  path?: string;
  content: string;
  summary: string;
  sizeBytes: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface ModelHandoffPackage {
  conversationId: string;
  taskId: string;
  fromModel?: string;
  toModel: string;
  reason: string;
  objective: string;
  currentGoal: string;
  currentStep?: string;
  completedWork: string[];
  pendingWork: string[];
  decisions: string[];
  constraints: string[];
  activeSkills: string[];
  activeTools: string[];
  recentToolResults: string[];
  artifacts: Array<{ name: string; type?: string; summary?: string }>;
  errors: string[];
  verificationStatus?: string;
  timestamp: string;
}

export interface ToolPermissionCheck {
  read?: boolean;
  write?: boolean;
  execute?: boolean;
  network?: boolean;
  destructive?: boolean;
}

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  inputSchema: Record<string, unknown>;
  execute: (args: Record<string, unknown>, context: { conversationId: string; runId?: string }) => Promise<{
    success: boolean;
    output?: unknown;
    summary: string;
    error?: string;
    isArtifact?: boolean;
    artifactData?: { name: string; type: ArtifactRecord['type']; content: string };
  }>;
  permissions: ToolPermissionCheck;
  timeoutMs: number;
  enabled: boolean;
  requiresApproval?: boolean;
}

export type UserRole = 'admin' | 'user';

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  passwordHash: string;
  salt: string;
  status: 'active' | 'suspended';
  avatar?: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  customApiKeys?: Record<string, string>; // User-scoped isolated BYOK keys
}

export interface UserPublicProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: 'active' | 'suspended';
  avatar?: string;
  createdAt: string;
  lastLoginAt?: string;
  customApiKeysMasked?: Record<string, string>;
}

export interface SystemFeatureFlags {
  allowPublicRegistration: boolean;
  enableWebSearch: boolean;
  enableSandboxExecution: boolean;
  enableAutoRouting: boolean;
  enableSkillCatalog: boolean;
  enforcePrivacyMode: boolean;
  defaultModelId: string;
  dailyGlobalTokenLimit: number;
  allowStandardUsersSystemKeys: boolean; // Security control: If false, standard accounts cannot consume Admin's paid cloud API keys
  maintenanceMode?: boolean;
  broadcastAnnouncement?: {
    text: string;
    type: 'info' | 'warning' | 'alert';
    active: boolean;
    updatedAt?: string;
  };
  defaultSecurityScope?: SecurityScopeLevel;
  dailyUserTokenQuota?: number;
}

export interface AuthSession {
  token: string;
  userId: string;
  userEmail: string;
  role: UserRole;
  createdAt: string;
  expiresAt: string;
}
