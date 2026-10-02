import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';
import { executeSearch } from '@/lib/search/engine';
import { ModelRouter } from '@/lib/providers/router';
import { retrieveRelevantMemories, buildMemoryContextPrompt } from '@/lib/memory/persistent-memory';
import { ScheduledTask } from '@/lib/types';

export const runtime = 'nodejs';

// Smart natural language schedule prompt parser
function parseNaturalLanguageSchedule(rawText: string): Partial<ScheduledTask> {
  const text = rawText.trim();
  let interval: ScheduledTask['interval'] = 'daily';
  let scheduleLabel = 'Every day at 9:00 AM';
  let timeOfDay = '09:00';
  const topics: string[] = [];

  const lower = text.toLowerCase();

  // Extract interval & time
  if (lower.includes('every hour') || lower.includes('hourly') || lower.includes('every 1 hour') || lower.includes('every 2 hour')) {
    interval = 'hourly';
    scheduleLabel = 'Every hour';
  } else if (lower.includes('every monday')) {
    interval = 'weekly';
    scheduleLabel = 'Every Monday';
    timeOfDay = '09:00';
  } else if (lower.includes('every thursday')) {
    interval = 'weekly';
    scheduleLabel = 'Every Thursday';
    timeOfDay = '18:00';
  } else if (lower.includes('every saturday') || lower.includes('weekend')) {
    interval = 'weekly';
    scheduleLabel = 'Every Saturday';
    timeOfDay = '09:00';
  } else if (lower.includes('every day') || lower.includes('daily')) {
    interval = 'daily';
    const timeMatch = lower.match(/(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
    if (timeMatch) {
      let h = parseInt(timeMatch[1], 10);
      const m = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
      const meridiem = timeMatch[3].toLowerCase();
      if (meridiem === 'pm' && h < 12) h += 12;
      if (meridiem === 'am' && h === 12) h = 0;
      timeOfDay = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      scheduleLabel = `Every day at ${timeMatch[1]}${timeMatch[2] ? `:${timeMatch[2]}` : ':00'} ${meridiem.toUpperCase()}`;
    }
  }

  // Extract topics by looking for keywords like "about", "for", "check", "monitor", "track"
  const topicMatch = text.match(/(?:check|monitor|track|send me|brief me on|about|updates on)\s+(.+?)(?:\s+every|\s+daily|\s+at|\.|$)/i);
  if (topicMatch && topicMatch[1]) {
    const rawTopics = topicMatch[1].split(/,| and |\+/).map(t => t.trim()).filter(Boolean);
    topics.push(...rawTopics);
  }

  // Infer title
  let title = text.replace(/(?:every day|every hour|every monday|every thursday|every saturday|daily|at \d+(?::\d+)?\s*(?:am|pm)?)/gi, '').trim();
  title = title.replace(/^(schedule a task to|schedule|remind me to|please|can you)/i, '').trim();
  if (!title) {
    title = topics.length > 0 ? `${topics.join(' & ')} Intelligence Monitor` : 'Custom Scheduled Task';
  } else {
    title = title.charAt(0).toUpperCase() + title.slice(1);
    if (title.length > 42) title = title.slice(0, 39) + '...';
  }

  return {
    title,
    description: `Autonomous scheduled monitor for ${topics.join(', ') || 'configured topics'}`,
    prompt: text,
    topics: topics.length > 0 ? topics : ['Technology Updates', 'Industry News'],
    interval,
    scheduleLabel,
    timeOfDay,
    useWebSearch: true,
    useMemory: true,
    outputStyle: 'executive_summary'
  };
}

// Autonomous Execution Core
export async function runScheduledTaskCore(taskId: string, requestedModelId?: string, conversationId?: string) {
  const task = db.getScheduledTask(taskId);
  if (!task) {
    throw new Error('Task not found');
  }

  const allModels = db.getModels();
  const targetModelId = requestedModelId || task.modelId || allModels.find(m => m.isAvailable)?.id || 'dedsec-ai-v1';

  // 1. Gather live real-time web search grounding if enabled
  let searchContext = '';
  if (task.useWebSearch !== false) {
    try {
      const topicKeywords = Array.isArray(task.topics) && task.topics.length > 0
        ? task.topics.slice(0, 3).join(' ')
        : task.title;

      const query = task.category === 'security'
        ? `${topicKeywords} latest CVE security advisories zero-day exploits`
        : task.category === 'brief'
        ? `${topicKeywords} today latest breaking technology developments`
        : topicKeywords;

      const searchResults = await executeSearch(query);
      if (searchResults && searchResults.sources && searchResults.sources.length > 0) {
        searchContext = `\n\n### [Live Real-Time Web Grounding Context]:\n` +
          searchResults.sources.slice(0, 4).map((s, i) => `${i + 1}. **[${s.title}](${s.url})**: ${s.snippet}`).join('\n');
      }
    } catch {
      // search fallback
    }
  }

  // 2. Gather user memory ledger / brain context if enabled
  let memoryContext = '';
  if (task.useMemory !== false) {
    try {
      const memoryQuery = `${task.title} ${(task.topics || []).join(' ')}`;
      const memories = await retrieveRelevantMemories({ query: memoryQuery, topN: 4 });
      if (memories && memories.length > 0) {
        memoryContext = `\n\n### [User Memory Ledger & Brain Profile]:\n${buildMemoryContextPrompt(memories)}`;
      }
    } catch {
      // memory fallback
    }
  }

  const nowFormatted = new Date().toLocaleString();
  const formattedTopics = Array.isArray(task.topics) && task.topics.length > 0
    ? task.topics.join(', ')
    : 'All Relevant Intelligence';

  const directivePrompt = `[DEDSEC AUTONOMOUS SCHEDULED MONITOR AGENT]
Timestamp: ${nowFormatted}
Routine: "${task.title}"
Schedule Recurrence: ${task.scheduleLabel}
Target Topics of Interest: ${formattedTopics}

Primary Directive:
${task.prompt}${memoryContext}${searchContext}

Synthesis Instructions:
Provide a polished, authoritative intelligence briefing tailored directly to the user's specific topics of interest. Structure your response cleanly with markdown:
1. 🎯 **Executive Summary**: High-impact, concise summary of developments today.
2. 🔍 **Key Findings by Topic**: Distinct sections or bullet points for each requested topic (${formattedTopics}).
3. ⚠️ **Priority Alerts & Critical Items**: Vulnerabilities, market moves, or urgent action points.
4. 🚀 **Recommended Next Steps**: Concrete actions or research paths.`;

  let generatedOutput = '';
  const tempConvId = conversationId || `conv-sched-${Date.now()}`;

  try {
    for await (const event of ModelRouter.stream({
      conversationId: tempConvId,
      messages: [
        {
          role: 'system',
          content: 'You are DEDSEC Autonomous Scheduled Monitor Agent. You analyze real-time web telemetry and personalize intelligence based on the user\'s known memory profile and requested topics.'
        },
        {
          role: 'user',
          content: directivePrompt
        }
      ],
      modelId: targetModelId,
      isLocalOnly: false,
      webSearch: false
    })) {
      if (event.type === 'delta') {
        generatedOutput += (event.data.text as string) || '';
      }
    }
  } catch (modelErr: any) {
    generatedOutput = `### [Autonomous Task Error]\nFailed to complete neural execution with engine \`${targetModelId}\`: ${modelErr?.message || 'Inference error'}\n\nPlease verify model server status or select an alternative cloud/local provider.`;
    db.updateScheduledTaskRun(taskId, generatedOutput, 'failed');
    const updated = db.getScheduledTask(taskId);
    return { success: false, task: updated, report: generatedOutput };
  }

  if (!generatedOutput.trim()) {
    generatedOutput = `### [Routine Completed]\nAutonomous monitor finished at ${nowFormatted}. No critical high-priority alerts triggered for configured topics: **${formattedTopics}**.`;
  }

  db.updateScheduledTaskRun(taskId, generatedOutput, 'success');
  const updated = db.getScheduledTask(taskId);
  return { success: true, task: updated, report: generatedOutput };
}

// GET /api/scheduled - Retrieve all scheduled tasks & stats
export async function GET() {
  try {
    const tasks = db.getScheduledTasks();
    const activeCount = tasks.filter(t => t.enabled).length;
    return NextResponse.json({
      tasks,
      activeCount,
      totalCount: tasks.length
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to fetch scheduled tasks' }, { status: 500 });
  }
}

// POST /api/scheduled - Create, update, toggle, run, or parse scheduled tasks
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, id, taskId, enabled, task, prompt, modelId, conversationId } = body;

    // 1. Execute task immediately with AI Brain
    if (action === 'run' || (!action && (taskId || id) && body.execute)) {
      const targetId = taskId || id;
      if (!targetId) {
        return NextResponse.json({ error: 'taskId is required to run schedule' }, { status: 400 });
      }
      const runResult = await runScheduledTaskCore(targetId, modelId, conversationId);
      return NextResponse.json(runResult);
    }

    // 2. Parse natural language schedule prompt
    if (action === 'parse_prompt') {
      if (!prompt) {
        return NextResponse.json({ error: 'prompt is required' }, { status: 400 });
      }
      const parsed = parseNaturalLanguageSchedule(prompt);
      return NextResponse.json({ success: true, parsed });
    }

    // 3. Toggle specific task
    if (action === 'toggle' && (id || taskId)) {
      const targetId = id || taskId;
      const updated = db.toggleScheduledTask(targetId, enabled);
      if (!updated) {
        return NextResponse.json({ error: 'Task not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, task: updated });
    }

    // 4. Save / update task
    const taskData = task || body;
    if (!taskData.title) {
      return NextResponse.json({ error: 'Task title is required' }, { status: 400 });
    }

    const saved = db.saveScheduledTask(taskData);
    return NextResponse.json({ success: true, task: saved });
  } catch (error: any) {
    console.error('Scheduled API Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to process scheduled task request' }, { status: 500 });
  }
}

// DELETE /api/scheduled - Delete a scheduled task
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Task id is required' }, { status: 400 });
    }

    const deleted = db.deleteScheduledTask(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Task not found or could not be deleted' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to delete scheduled task' }, { status: 500 });
  }
}
