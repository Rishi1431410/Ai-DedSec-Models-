import { NextRequest, NextResponse } from 'next/server';
import { searchHuggingFaceVisionModels } from '@/lib/models/huggingface';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q') || '';
  try {
    const results = await searchHuggingFaceVisionModels(query);
    return NextResponse.json({
      success: true,
      count: results.length,
      models: results
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error searching Hugging Face';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
