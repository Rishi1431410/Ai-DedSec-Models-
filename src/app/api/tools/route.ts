import { NextRequest, NextResponse } from 'next/server';
import { toolRegistry } from '@/lib/tools/registry';

export async function GET(req: NextRequest) {
  try {
    const tools = toolRegistry.getAllTools().map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      category: t.category,
      enabled: t.enabled,
      timeoutMs: t.timeoutMs,
      permissions: t.permissions,
      inputSchema: t.inputSchema
    }));

    return NextResponse.json({
      success: true,
      total: tools.length,
      tools
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch tools';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
