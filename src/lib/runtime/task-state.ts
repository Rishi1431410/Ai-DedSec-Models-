/**
 * DEDSEC AI Runtime: Task State & Continuation Engine
 * 
 * Provides canonical, persistent task state that survives across:
 * - Multi-turn conversations
 * - Model switching (e.g. Gemini -> Qwen -> Codestral)
 * - Browser refresh / disconnects
 * - Prompt continuation commands ("continue", "do next part", "fix that")
 */

import { db } from '../storage';
import { TaskState, TaskPlanStep, ModelHandoffPackage } from '../types';

/**
 * Common continuation phrases that signal the user is asking to proceed with the active task.
 */
const CONTINUATION_PATTERNS = [
  /\b(continue|proceed|keep going|go ahead|resume)\b/i,
  /\b(?:now\s+)?do the next (step|part|item|task)\b/i,
  /\b(?:now\s+)?next (step|part|item)\b/i,
  /\bnow implement (it|that|this|the next part)\b/i,
  /\bnow fix (it|that|the bug|the error|the issue)\b/i,
  /\bwhat('s| is) (the )?next (step|action)\b/i
];

/**
 * Gets the existing TaskState for a conversation or initializes a clean, structured state.
 */
export function getOrCreateTaskState(conversationId: string, initialPrompt?: string): TaskState {
  const existing = db.getTaskState(conversationId);
  const isCasual = Boolean(
    initialPrompt &&
    /^(hi|hello|hey|greetings|hola|yo|good\s+(morning|afternoon|evening)|howdy)\b(\s+(there|assistant|dedsec|bot|team|all|friend|everyone))?[!?.]*$/i.test(initialPrompt.trim())
  );

  if (existing) {
    // If existing state was casual, but the user now provides a substantive prompt, upgrade to active task
    if (existing.objective === 'General Conversation' && initialPrompt && !isCasual) {
      const cleanTitle = initialPrompt.slice(0, 80).replace(/[\r\n]+/g, ' ').trim();
      existing.objective = cleanTitle;
      existing.currentGoal = cleanTitle;
      existing.currentStep = {
        id: 'step-1',
        description: 'Analyze requirements, architecture, and establish execution plan',
        status: 'running'
      };
      existing.plan = [
        { id: 'step-1', title: 'Architecture & execution plan', status: 'running' },
        { id: 'step-2', title: 'Core implementation / execution', status: 'pending' },
        { id: 'step-3', title: 'Verification & testing', status: 'pending' }
      ];
      existing.pendingWork = ['Core implementation / execution', 'Verification & testing'];
      existing.updatedAt = new Date().toISOString();
      db.saveTaskState(existing);
    }
    return existing;
  }

  const title = initialPrompt && !isCasual
    ? initialPrompt.slice(0, 80).replace(/[\r\n]+/g, ' ').trim()
    : (isCasual ? 'General Conversation' : 'Active Engineering Task');

  const defaultState: TaskState = {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    conversationId,
    objective: title,
    currentGoal: title,
    currentStep: isCasual ? undefined : {
      id: 'step-1',
      description: 'Analyze requirements, architecture, and establish execution plan',
      status: 'running'
    },
    plan: isCasual ? [] : [
      { id: 'step-1', title: 'Architecture & execution plan', status: 'running' },
      { id: 'step-2', title: 'Core implementation / execution', status: 'pending' },
      { id: 'step-3', title: 'Verification & testing', status: 'pending' }
    ],
    completedWork: [],
    pendingWork: isCasual ? [] : ['Core implementation / execution', 'Verification & testing'],
    decisions: [],
    constraints: ['Preserve existing working interfaces', 'Produce production-grade code without placeholders'],
    activeSkills: [],
    activeTools: [],
    artifacts: [],
    importantToolResults: [],
    errors: [],
    updatedAt: new Date().toISOString()
  };

  db.saveTaskState(defaultState);
  return defaultState;
}

/**
 * Determines whether the user's message is a task continuation command
 * and resolves the effective goal and context from TaskState.
 */
export function resolveTaskContinuation(userPrompt: string, taskState: TaskState): {
  isContinuation: boolean;
  effectiveGoal: string;
  continuationDirective?: string;
} {
  const clean = userPrompt.trim();
  const isMatch = CONTINUATION_PATTERNS.some((pattern) => pattern.test(clean));

  if (!isMatch) {
    return {
      isContinuation: false,
      effectiveGoal: userPrompt
    };
  }

  const currentStepDesc = taskState.currentStep?.description || taskState.pendingWork[0] || 'Next unfinished step in plan';
  const completedList = taskState.completedWork.length > 0
    ? taskState.completedWork.slice(-4).map((c) => `✓ ${c}`).join('\n')
    : '(None recorded yet)';
  const pendingList = taskState.pendingWork.length > 0
    ? taskState.pendingWork.slice(0, 4).map((p) => `→ ${p}`).join('\n')
    : '(Proceeding to final verification)';

  const directive = `[ACTIVE TASK CONTINUATION DIRECTIVE]
The user said "${clean}". This is an explicit continuation command for the active engineering task.
DO NOT ask the user to repeat the task or project details.
- Overall Objective: "${taskState.objective}"
- Current Step to Execute: "${currentStepDesc}"
Completed Work:
${completedList}
Pending Work:
${pendingList}
Action: Continue immediately from "${currentStepDesc}". Implement the exact code/changes required and verify correctness.`;

  return {
    isContinuation: true,
    effectiveGoal: currentStepDesc,
    continuationDirective: directive
  };
}

/**
 * Parses assistant responses to identify completed tasks, new steps, and architectural decisions.
 */
export function extractTaskProgress(assistantResponse: string, taskState: TaskState): TaskState {
  let updated = false;

  // 1. Detect completed steps (e.g. ✓ or [x] or "Completed: ...")
  const checkMatches = assistantResponse.match(/(?:✓|\[x\])\s+([^\r\n]{5,100})/gi);
  if (checkMatches) {
    for (const match of checkMatches) {
      const item = match.replace(/^(?:✓|\[x\])\s+/i, '').trim();
      if (!taskState.completedWork.includes(item)) {
        taskState.completedWork.push(item);
        // remove from pending if present
        taskState.pendingWork = taskState.pendingWork.filter((p) => !p.toLowerCase().includes(item.toLowerCase()));
        updated = true;
      }
    }
  }

  // 2. Detect decisions (e.g. "Decision: ...", "Architectural Decision: ...")
  const decMatches = assistantResponse.match(/(?:Architectural Decision|Decision|Locked Decision):\s*([^\r\n]+)/gi);
  if (decMatches) {
    for (const dMatch of decMatches) {
      const decisionText = dMatch.replace(/^(?:Architectural Decision|Decision|Locked Decision):\s*/i, '').trim();
      if (!taskState.decisions.some((d) => d.decision.toLowerCase() === decisionText.toLowerCase())) {
        taskState.decisions.push({
          id: `dec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          decision: decisionText,
          timestamp: new Date().toISOString()
        });
        updated = true;
      }
    }
  }

  // 3. Detect next step (e.g. "Next step: ...", "Next action: ...")
  const nextMatch = assistantResponse.match(/(?:Next step|Next action|Upcoming):\s*([^\r\n]+)/i);
  if (nextMatch && nextMatch[1]) {
    const nextDesc = nextMatch[1].trim();
    taskState.currentStep = {
      id: `step-${Date.now()}`,
      description: nextDesc,
      status: 'pending'
    };
    if (!taskState.pendingWork.includes(nextDesc)) {
      taskState.pendingWork.unshift(nextDesc);
    }
    updated = true;
  }

  // 4. Detect constraints (e.g. "Constraint: ...", "Key Constraint: ...")
  const conMatches = assistantResponse.match(/(?:Key Constraint|Constraint|Rule):\s*([^\r\n]+)/gi);
  if (conMatches) {
    if (!taskState.constraints) taskState.constraints = [];
    for (const cMatch of conMatches) {
      const conText = cMatch.replace(/^(?:Key Constraint|Constraint|Rule):\s*/i, '').trim();
      if (!taskState.constraints.includes(conText)) {
        taskState.constraints.push(conText);
        updated = true;
      }
    }
  }

  if (updated) {
    db.saveTaskState(taskState);
  }

  return taskState;
}

/**
 * Creates a Model Handoff Package when switching models.
 */
export function buildModelHandoffPackage(
  taskState: TaskState,
  fromModel?: string,
  toModel: string = 'Active Model',
  reason: string = 'User model switch'
): ModelHandoffPackage {
  return {
    conversationId: taskState.conversationId,
    taskId: taskState.id,
    fromModel,
    toModel,
    reason,
    objective: taskState.objective,
    currentGoal: taskState.currentGoal,
    currentStep: taskState.currentStep?.description,
    completedWork: taskState.completedWork,
    pendingWork: taskState.pendingWork,
    decisions: taskState.decisions.map((d) => d.decision),
    constraints: taskState.constraints,
    activeSkills: taskState.activeSkills,
    activeTools: taskState.activeTools,
    recentToolResults: taskState.importantToolResults.map((r) => `[${r.toolName}] ${r.summary}`),
    artifacts: taskState.artifacts.map((a) => ({ name: a.name, type: a.type, summary: a.summary })),
    errors: taskState.errors.map((e) => e.message),
    verificationStatus: taskState.verificationStatus,
    timestamp: new Date().toISOString()
  };
}

/**
 * Formats TaskState into a compact, high-signal prompt block for model context.
 */
export function formatTaskStatePrompt(taskState: TaskState, handoff?: ModelHandoffPackage): string {
  const lines: string[] = [
    `=== DEDSEC CANONICAL TASK STATE ===`,
    `Objective: ${taskState.objective}`,
    `Current Goal: ${taskState.currentGoal}`
  ];

  if (taskState.currentStep) {
    lines.push(`Current Step: [${taskState.currentStep.status.toUpperCase()}] ${taskState.currentStep.description}`);
  }

  if (taskState.completedWork.length > 0) {
    lines.push(`Completed Work:`);
    taskState.completedWork.slice(-4).forEach((c) => lines.push(`  ✓ ${c}`));
  }

  if (taskState.pendingWork.length > 0) {
    lines.push(`Pending Steps:`);
    taskState.pendingWork.slice(0, 4).forEach((p) => lines.push(`  → ${p}`));
  }

  if (taskState.decisions.length > 0) {
    lines.push(`Locked Architectural Decisions:`);
    taskState.decisions.slice(-3).forEach((d) => lines.push(`  • ${d.decision}`));
  }

  if (taskState.constraints.length > 0) {
    lines.push(`Constraints: ${taskState.constraints.join(' | ')}`);
  }

  if (taskState.importantToolResults.length > 0) {
    lines.push(`Recent Tool Verifications:`);
    taskState.importantToolResults.slice(-2).forEach((r) => lines.push(`  [${r.toolName}] ${r.summary}`));
  }

  if (handoff) {
    lines.push(``);
    lines.push(`[MODEL HANDOFF NOTICE]`);
    lines.push(`You were selected (${handoff.toModel}) to continue this task (previously handled by ${handoff.fromModel || 'previous model'}).`);
    lines.push(`Seamlessly continue the task from "${handoff.currentStep || taskState.objective}" without resetting progress.`);
  }

  lines.push(`===================================`);
  return lines.join('\n');
}
