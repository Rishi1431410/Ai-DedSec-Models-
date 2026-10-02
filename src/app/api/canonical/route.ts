import { NextRequest, NextResponse } from 'next/server';
import {
  getCanonicalState,
  updateCanonicalState,
  lockDecision
} from '@/lib/context/canonical-state';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get('conversationId') || 'default-session';
    const state = getCanonicalState(conversationId);
    return NextResponse.json({ state });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to retrieve canonical state';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { conversationId = 'default-session', action, topic, decision, rationale, modelName, taskTitle } = body;

    if (action === 'lock_decision') {
      lockDecision(
        conversationId,
        topic || 'General',
        decision || '',
        rationale || '',
        modelName || 'User'
      );
      return NextResponse.json({ success: true, state: getCanonicalState(conversationId) });
    }

    if (action === 'add_task') {
      const updated = updateCanonicalState(conversationId, (prev) => ({
        tasks: [
          ...prev.tasks,
          {
            id: `task-${Date.now()}`,
            title: taskTitle || 'New task',
            status: 'pending',
            updatedAt: new Date().toISOString()
          }
        ]
      }));
      return NextResponse.json({ success: true, state: updated });
    }

    if (action === 'update_goal') {
      const updated = updateCanonicalState(conversationId, (prev) => ({
        activeGoal: body.activeGoal || prev.activeGoal
      }));
      return NextResponse.json({ success: true, state: updated });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update canonical state';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
