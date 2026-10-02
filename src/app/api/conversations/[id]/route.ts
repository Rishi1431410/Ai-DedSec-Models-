import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';
import { getAuthenticatedUserFromRequest } from '@/lib/auth/auth-service';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getAuthenticatedUserFromRequest(req);
  const isAdmin = session?.role === 'admin';
  const userId = session?.userId;

  let conversation = db.getConversation(id);
  // Only strictly block if session is active AND both session user and conversation user exist AND user is non-admin AND IDs mismatch
  if (conversation && session && !isAdmin && conversation.userId && userId && conversation.userId !== userId) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
  }

  if (!conversation) {
    conversation = {
      id,
      title: 'New Conversation',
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
      updatedAt: new Date().toISOString(),
      messages: [],
      userId: userId
    };
  }

  const taskState = db.getTaskState(id) || null;
  const artifacts = db.getArtifacts(id);
  const runs = db.getRuns(id);

  return NextResponse.json({ conversation, taskState, artifacts, runs });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getAuthenticatedUserFromRequest(req);
  const isAdmin = session?.role === 'admin';
  const userId = session?.userId;

  const conversation = db.getConversation(id);
  if (conversation && !isAdmin && conversation.userId && conversation.userId !== userId) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const updated = db.updateConversation(id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }
    return NextResponse.json({ conversation: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Update failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getAuthenticatedUserFromRequest(req);
  const isAdmin = session?.role === 'admin';
  const userId = session?.userId;

  const conversation = db.getConversation(id);
  if (conversation && !isAdmin && conversation.userId && conversation.userId !== userId) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  db.deleteConversation(id);
  return NextResponse.json({ success: true });
}

