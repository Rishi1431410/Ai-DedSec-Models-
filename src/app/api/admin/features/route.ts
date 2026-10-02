import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth/auth-service';
import { db } from '@/lib/storage';

async function checkAdmin(req: NextRequest) {
  const token = req.cookies.get('dedsec_session')?.value || req.headers.get('authorization')?.replace('Bearer ', '');
  const res = await AuthService.verifySession(token);
  if (!res.authenticated || !res.user || res.user.role !== 'admin') {
    return null;
  }
  return res.user;
}

export async function GET(req: NextRequest) {
  const flags = db.getFeatureFlags();
  return NextResponse.json({ featureFlags: flags });
}

export async function POST(req: NextRequest) {
  const admin = await checkAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const updated = db.updateFeatureFlags(body);
    db.addAuditLog('ADMIN_FEATURE_FLAGS_UPDATE', { updatedBy: admin.email, flags: updated });
    return NextResponse.json({ success: true, featureFlags: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Update failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
