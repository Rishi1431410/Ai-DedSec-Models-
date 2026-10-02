import { NextRequest, NextResponse } from 'next/server';
import { toolRegistry } from '@/lib/tools/registry';
import { runInSandbox } from '@/lib/tools/sandbox';
import { db } from '@/lib/storage';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { toolName, args, conversationId, runId, language, code, timeoutMs } = body;

    // 1. If explicit toolName provided, execute through central toolRegistry
    if (toolName) {
      const result = await toolRegistry.execute(toolName, args || {}, {
        conversationId: conversationId || 'api-direct',
        runId
      });
      return NextResponse.json(result);
    }

    // 2. Legacy sandbox code execution
    if (code) {
      db.addAuditLog('TOOL_SANDBOX_EXEC', { language, codeSnippet: code.slice(0, 100) });
      const result = await runInSandbox({ language: language || 'javascript', code, timeoutMs });
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: 'toolName or code is required' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Execution error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

