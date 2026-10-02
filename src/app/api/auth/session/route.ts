import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth/auth-service';
import { db } from '@/lib/storage';

export async function GET(req: NextRequest) {
  try {
    const tokenFromCookie = req.cookies.get('dedsec_session')?.value;
    const authHeader = req.headers.get('authorization');
    const tokenFromHeader = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;

    const token = tokenFromCookie || tokenFromHeader;
    const sessionRes = await AuthService.verifySession(token);
    const flags = db.getFeatureFlags();

    if (!sessionRes.authenticated || !sessionRes.user) {
      return NextResponse.json({
        authenticated: false,
        featureFlags: flags
      });
    }

    return NextResponse.json({
      authenticated: true,
      user: sessionRes.user,
      featureFlags: flags
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Session verification error';
    return NextResponse.json({ error: message, authenticated: false }, { status: 500 });
  }
}
