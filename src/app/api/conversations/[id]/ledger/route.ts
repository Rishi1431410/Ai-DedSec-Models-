import { NextRequest, NextResponse } from 'next/server';
import { getConversationLedger, saveConversationLedger } from '@/lib/memory/ledger';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const ledger = await getConversationLedger(id);
    return NextResponse.json({ ledger });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to retrieve ledger';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { overallGoal, milestonesDone, bugsResolved, pendingTasks, systemInvariants } = body;

    const current = await getConversationLedger(id);

    const updated = {
      conversationId: id,
      overallGoal: overallGoal !== undefined ? overallGoal : current.overallGoal,
      milestonesDone: milestonesDone || current.milestonesDone,
      bugsResolved: bugsResolved || current.bugsResolved,
      pendingTasks: pendingTasks || current.pendingTasks,
      systemInvariants: systemInvariants || current.systemInvariants,
      updatedAt: new Date().toISOString()
    };

    const saved = await saveConversationLedger(updated);
    return NextResponse.json({ success: saved, ledger: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update ledger';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
