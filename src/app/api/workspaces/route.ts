import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';

export async function GET() {
  const workspaces = db.getWorkspaces();
  return NextResponse.json({ workspaces });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ws = db.createWorkspace(body);
    return NextResponse.json({ workspace: ws });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create workspace';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
