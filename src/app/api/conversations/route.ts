import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';
import { AuthService } from '@/lib/auth/auth-service';

async function getUserFromRequest(req: NextRequest) {
  const token = req.cookies.get('dedsec_session')?.value || req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return null;
  const res = await AuthService.verifySession(token);
  return res.authenticated && res.user ? res.user : null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const workspaceId = searchParams.get('workspaceId') || undefined;
  const user = await getUserFromRequest(req);

  // If user is admin, allow viewing all conversations. If normal user, filter by user.id
  let conversations = db.getConversations(workspaceId);
  if (user && user.role !== 'admin') {
    conversations = conversations.filter((c) => c.userId === user.id);
  }

  return NextResponse.json({ conversations });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    const body = await req.json();
    const conv = db.createConversation({
      workspaceId: body.workspaceId || 'ws-general',
      title: body.title || 'New Conversation',
      activeModelId: body.activeModelId,
      activeProviderId: body.activeProviderId,
      userId: user?.id,
      userEmail: user?.email
    });
    return NextResponse.json({ conversation: conv });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error creating conversation';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

