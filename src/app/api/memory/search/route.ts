import { NextRequest, NextResponse } from 'next/server';
import { retrieveRelevantMemories, buildMemoryContextPrompt } from '@/lib/memory/persistent-memory';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { query, conversationId, topN = 5, minRelevance = 0.2 } = body;

    if (!query) {
      return NextResponse.json({ error: 'Query string is required' }, { status: 400 });
    }

    const memories = await retrieveRelevantMemories({
      query,
      conversationId,
      topN: Number(topN) || 5,
      minRelevance: Number(minRelevance) || 0.2,
      modelUsed: 'Interactive Search API'
    });

    const contextPromptDirective = buildMemoryContextPrompt(memories);

    return NextResponse.json({
      query,
      count: memories.length,
      memories,
      contextPromptDirective
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Search failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
