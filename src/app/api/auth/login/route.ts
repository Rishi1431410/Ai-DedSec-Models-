import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth/auth-service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    const result = await AuthService.login(email, password);
    if (!result.success || !result.token) {
      return NextResponse.json({ error: result.error || 'Login failed' }, { status: 401 });
    }

    const response = NextResponse.json({
      success: true,
      user: result.user,
      token: result.token
    });

    // Set HTTP-only session cookie
    response.cookies.set({
      name: 'dedsec_session',
      value: result.token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60 // 30 days
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Login error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
