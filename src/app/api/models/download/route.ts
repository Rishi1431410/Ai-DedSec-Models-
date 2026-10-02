import { NextRequest, NextResponse } from 'next/server';
import { downloadGGUFModel, CURATED_VISION_GGUF_MODELS } from '@/lib/models/huggingface';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { modelId, customModel } = body;

    let target = CURATED_VISION_GGUF_MODELS.find((m) => m.id === modelId);
    if (!target && customModel) {
      target = customModel;
    }

    if (!target) {
      return NextResponse.json({ error: 'Model specification not found' }, { status: 400 });
    }

    const result = await downloadGGUFModel(target);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Model download failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
