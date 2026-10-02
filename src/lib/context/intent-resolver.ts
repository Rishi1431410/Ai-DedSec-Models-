/**
 * DEDSEC Intent & Coreference Resolver
 * Translates natural human follow-up shorthand ("continue", "fix it", "what about that?", "do the same")
 * into fully resolved, context-grounded instructions by binding to the canonical state and conversation history.
 */

import { CanonicalState } from './canonical-state';

export interface ResolvedIntent {
  originalQuery: string;
  resolvedQuery: string;
  wasResolved: boolean;
  intentCategory: 'coding' | 'debugging' | 'explanation' | 'refactoring' | 'research' | 'agent_workflow';
  groundedEntities: string[];
  inferredAction: string;
}

/**
 * Checks for conversational follow-up triggers and resolves them against prior turns.
 */
export function resolveUserIntent(
  userQuery: string,
  history: Array<{ role: string; content: string; toolCalls?: any[]; toolResults?: any[] }>,
  canonicalState?: CanonicalState
): ResolvedIntent {
  const trimmed = userQuery.trim();
  const lower = trimmed.toLowerCase();

  // 1. Check for "continue" / "go on" / "next step"
  if (/^(continue|go on|next|proceed|next step|keep going)\b/i.test(lower)) {
    const pendingTask = canonicalState?.tasks.find((t) => t.status === 'pending' || t.status === 'in_progress');
    const lastAssistantMsg = [...history].reverse().find((m) => m.role === 'assistant');

    let expansion = 'Continue the previous operation without interruption.';
    if (pendingTask) {
      expansion = `Proceed directly with the next pending task: "${pendingTask.title}". Carry forward all existing conventions, code structures, and established patterns.`;
    } else if (lastAssistantMsg) {
      expansion = `Continue directly from where you left off in the previous response: "${lastAssistantMsg.content.slice(-150).replace(/\n/g, ' ')}".`;
    }

    return {
      originalQuery: trimmed,
      resolvedQuery: expansion,
      wasResolved: true,
      intentCategory: 'agent_workflow',
      groundedEntities: pendingTask ? [pendingTask.title] : [],
      inferredAction: 'resume_previous_workflow'
    };
  }

  // 2. Check for "fix it" / "fix this" / "solve the bug"
  if (/^(fix it|fix this|fix the error|solve it|resolve it|fix bug)\b/i.test(lower)) {
    // Look for recent error or test failure in tool results or assistant turns
    let detectedError = '';
    for (const msg of [...history].reverse()) {
      if (msg.toolResults) {
        for (const tr of msg.toolResults) {
          if (tr.error || (typeof tr.result === 'string' && /error|failed|exception/i.test(tr.result))) {
            detectedError = tr.error || tr.result;
            break;
          }
        }
      }
      if (detectedError) break;
      if (msg.role === 'user' && /error|failed|exception|bug|broken/i.test(msg.content)) {
        detectedError = msg.content;
        break;
      }
    }

    const resolved = detectedError
      ? `Diagnose and fix the reported error:\n"${detectedError.slice(0, 300)}"\nIdentify root cause, apply safe correction, and verify that all dependent modules remain intact.`
      : `Diagnose the most recent issue discussed in the conversation, pinpoint root cause, and provide the complete drop-in fix with zero placeholders.`;

    return {
      originalQuery: trimmed,
      resolvedQuery: resolved,
      wasResolved: true,
      intentCategory: 'debugging',
      groundedEntities: detectedError ? ['recent_error_trace'] : [],
      inferredAction: 'resolve_active_bug'
    };
  }

  // 3. Check for "what about that?" / "what about its features?"
  if (/^what about (that|this|it|its (features|code|setup|implementation))\?/i.test(lower)) {
    const lastTopic = canonicalState?.activeTopics[0] || 'the discussed component';
    return {
      originalQuery: trimmed,
      resolvedQuery: `Provide an in-depth breakdown of ${lastTopic}, covering its technical specifications, integration requirements, and security considerations.`,
      wasResolved: true,
      intentCategory: 'explanation',
      groundedEntities: [lastTopic],
      inferredAction: 'expand_topic_details'
    };
  }

  // 4. Default intent classification
  let category: ResolvedIntent['intentCategory'] = 'coding';
  if (/bug|error|fail|crash|exception|traceback|undefined|null/i.test(lower)) {
    category = 'debugging';
  } else if (/why|explain|how does|what is|difference between|overview/i.test(lower)) {
    category = 'explanation';
  } else if (/clean|refactor|optimize|modernize|simplify|reorganize/i.test(lower)) {
    category = 'refactoring';
  } else if (/research|compare|paper|benchmark|state of the art/i.test(lower)) {
    category = 'research';
  } else if (/pipeline|agent|multi-step|workflow|automate/i.test(lower)) {
    category = 'agent_workflow';
  }

  return {
    originalQuery: trimmed,
    resolvedQuery: trimmed,
    wasResolved: false,
    intentCategory: category,
    groundedEntities: canonicalState?.activeTopics || [],
    inferredAction: 'standard_execution'
  };
}
