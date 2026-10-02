import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth/auth-service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, name } = body;

    const result = await AuthService.register(email, password, name);
    if (!result.success || !result.token) {
      return NextResponse.json({ error: result.error || 'Registration failed' }, { status: 400 });
    }

    const response = NextResponse.json({
      success: true,
      user: result.user,
      token: result.token
    });

    response.cookies.set({
      name: 'dedsec_session',
      value: result.token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Registration error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
