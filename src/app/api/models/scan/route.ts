import { NextResponse } from 'next/server';
import { scanLocalModelsStore } from '@/lib/models/scanner';
import { db } from '@/lib/storage';

export async function GET() {
  try {
    const scanned = scanLocalModelsStore();
    const allModels = db.getModels();
    return NextResponse.json({
      success: true,
      scannedCount: scanned.length,
      models: scanned,
      allWorkspaceModels: allModels
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to scan models directory';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
