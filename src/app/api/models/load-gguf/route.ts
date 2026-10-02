import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { LlamafileAdapter } from '@/lib/providers/llamafile';
import { MODELS_STORE_DIR, scanLocalModelsStore, ScannedGGUF } from '@/lib/models/scanner';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { fileName, action = 'start' } = body;

    if (action === 'stop') {
      await LlamafileAdapter.stopServer();
      return NextResponse.json({ success: true, message: 'Local llamafile server stopped' });
    }

    if (!fileName) {
      return NextResponse.json({ error: 'fileName is required' }, { status: 400 });
    }

    const fullPath = path.join(MODELS_STORE_DIR, fileName);
    const result = await LlamafileAdapter.startServer(fullPath);

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to manage llamafile server';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  const health = await LlamafileAdapter.checkHealth();
  const binaryExists = Boolean(LlamafileAdapter.getBinaryPath());
  const scanned = scanLocalModelsStore();

  const mmprojFiles = fs.existsSync(MODELS_STORE_DIR)
    ? fs.readdirSync(MODELS_STORE_DIR).filter((f) => f.toLowerCase().startsWith('mmproj-') && f.toLowerCase().endsWith('.gguf'))
    : [];

  return NextResponse.json({
    online: health.online,
    activeModel: health.model,
    currentModel: health.model,
    binaryExists,
    port: 8080,
    availableGgufs: scanned.map((g: ScannedGGUF) => ({
      name: g.fileName,
      path: g.filePath,
      sizeBytes: g.sizeBytes,
      sizeMb: g.sizeMb,
      quantization: g.quantization,
      parameters: g.parameters,
      isVision: g.isVision,
      architecture: g.architecture
    })),
    mmprojFiles
  });
}
