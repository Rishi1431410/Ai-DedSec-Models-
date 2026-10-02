import { NextRequest, NextResponse } from 'next/server';
import { runScheduledTaskCore } from '../route';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { taskId, id, modelId, conversationId } = body;
    const targetId = taskId || id;

    if (!targetId) {
      return NextResponse.json({ error: 'taskId is required' }, { status: 400 });
    }

    const result = await runScheduledTaskCore(targetId, modelId, conversationId);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Execution failed' }, { status: 500 });
  }
}
