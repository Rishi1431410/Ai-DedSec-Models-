import { NextRequest, NextResponse } from 'next/server';
import {
  getAllMemories,
  getMemoryAuditLogs,
  addMemoryEntry,
  updateMemoryEntry,
  deleteMemoryEntry,
  clearAllMemories,
  extractAndSaveMemories
} from '@/lib/memory/persistent-memory';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const memories = await getAllMemories();
    const auditLogs = await getMemoryAuditLogs(30);

    const stats = {
      total: memories.length,
      globalCount: memories.filter((m) => m.scope === 'global').length,
      sessionCount: memories.filter((m) => m.scope === 'session').length,
      categories: {
        user_preference: memories.filter((m) => m.category === 'user_preference').length,
        project_fact: memories.filter((m) => m.category === 'project_fact').length,
        instruction: memories.filter((m) => m.category === 'instruction').length,
        conversation_insight: memories.filter((m) => m.category === 'conversation_insight').length,
        code_pattern: memories.filter((m) => m.category === 'code_pattern').length
      }
    };

    return NextResponse.json({ memories, auditLogs, stats });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch persistent memories';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, content, category, scope, importance, userMessage, assistantResponse, conversationId, modelName } = body;

    // Automatic extraction action
    if (action === 'extract') {
      const extracted = await extractAndSaveMemories({
        userMessage: userMessage || '',
        assistantResponse: assistantResponse || '',
        conversationId: conversationId || 'general',
        modelName: modelName || 'system'
      });
      return NextResponse.json({ success: true, extracted });
    }

    if (!content || typeof content !== 'string') {
      return NextResponse.json({ error: 'Memory content is required' }, { status: 400 });
    }

    const newMemory = await addMemoryEntry({
      content: content.trim(),
      category: category || 'user_preference',
      scope: scope || 'global',
      importance: Number(importance) || 3
    });

    return NextResponse.json({ success: true, memory: newMemory });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create memory entry';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, content, category, scope, importance, halfLifeDays } = body;

    if (!id) {
      return NextResponse.json({ error: 'Memory id is required' }, { status: 400 });
    }

    const updated = await updateMemoryEntry(id, {
      content,
      category,
      scope,
      importance,
      halfLifeDays
    });

    if (!updated) {
      return NextResponse.json({ error: 'Memory entry not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, memory: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update memory';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const all = searchParams.get('all');

    if (all === 'true') {
      await clearAllMemories();
      return NextResponse.json({ success: true, clearedAll: true });
    }

    if (!id) {
      return NextResponse.json({ error: 'Memory id is required' }, { status: 400 });
    }

    const deleted = await deleteMemoryEntry(id);
    return NextResponse.json({ success: deleted });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete memory';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
