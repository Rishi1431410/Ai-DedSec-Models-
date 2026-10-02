import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth/auth-service';

async function checkAdmin(req: NextRequest) {
  const token = req.cookies.get('dedsec_session')?.value || req.headers.get('authorization')?.replace('Bearer ', '');
  const res = await AuthService.verifySession(token);
  if (!res.authenticated || !res.user || res.user.role !== 'admin') {
    return null;
  }
  return res.user;
}

export async function GET(req: NextRequest) {
  const admin = await checkAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
  }

  try {
    const stats = await AuthService.adminGetStats();
    return NextResponse.json({ stats });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to retrieve stats';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
