import { NextResponse } from 'next/server';
import { getHardwareStatus } from '@/lib/sysinfo/hardware';
import { db } from '@/lib/storage';

export async function GET() {
  try {
    const hardware = await getHardwareStatus();
    const usage = db.getUsageSummary();
    const settings = db.getSettings();

    return NextResponse.json({
      hardware,
      usage,
      settings
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to retrieve system status';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
