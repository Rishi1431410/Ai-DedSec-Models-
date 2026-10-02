import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth/auth-service';

export async function POST(req: NextRequest) {
  try {
    const tokenFromCookie = req.cookies.get('dedsec_session')?.value;
    const authHeader = req.headers.get('authorization');
    const tokenFromHeader = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const token = tokenFromCookie || tokenFromHeader;

    await AuthService.logout(token);

    const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
    response.cookies.delete('dedsec_session');
    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Logout error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
