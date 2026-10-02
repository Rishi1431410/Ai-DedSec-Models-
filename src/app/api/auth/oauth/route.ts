import { NextRequest, NextResponse } from 'next/server';
import { db, hashPassword } from '@/lib/storage';
import { AuthService } from '@/lib/auth/auth-service';
import { UserAccount, AuthSession } from '@/lib/types';
import { createSessionToken } from '@/lib/crypto';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, name, avatar, providerId } = body;

    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return NextResponse.json({ error: 'Email is required for OAuth callback' }, { status: 400 });
    }

    // Check if user already exists
    let user = db.getUserByEmail(cleanEmail);

    if (!user) {
      // Check feature flags for public registration
      const flags = db.getFeatureFlags();
      if (!flags.allowPublicRegistration) {
        return NextResponse.json(
          { error: 'Public registration is currently disabled by administrator' },
          { status: 403 }
        );
      }

      // Auto-provision OAuth user account
      const now = new Date();
      const randomSecret = crypto.randomBytes(32).toString('hex');
      const { hash, salt } = hashPassword(randomSecret);

      const isPrivilegedEmail = ['admin1410zx@gmail.com', 'itzzz.mani.rishi143y@gmail.com', 'techyash990@gmail.com'].includes(cleanEmail);
      user = {
        id: `oauth-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        email: cleanEmail,
        name: (name || cleanEmail.split('@')[0]).trim(),
        role: isPrivilegedEmail ? 'admin' : 'user',
        passwordHash: hash,
        salt,
        status: 'active',
        avatar: avatar || undefined,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        lastLoginAt: now.toISOString()
      };

      db.addOrUpdateUser(user);
      db.addAuditLog('OAUTH_REGISTER', { userId: user.id, email: user.email, provider: 'google' });
    } else {
      if (user.status === 'suspended') {
        return NextResponse.json(
          { error: 'Account suspended. Contact administrator.' },
          { status: 403 }
        );
      }
      // Update last login & ensure admin role for owner
      user.lastLoginAt = new Date().toISOString();
      if (['admin1410zx@gmail.com', 'itzzz.mani.rishi143y@gmail.com', 'techyash990@gmail.com'].includes(cleanEmail)) {
        user.role = 'admin';
      }
      if (name && !user.name) user.name = name;
      if (avatar && !user.avatar) user.avatar = avatar;
      db.addOrUpdateUser(user);
      db.addAuditLog('OAUTH_LOGIN', { userId: user.id, email: user.email, provider: 'google' });
    }

    // Create session token (valid for 30 days)
    const now = new Date();
    const token = createSessionToken({
      userId: user.id,
      userEmail: user.email,
      role: user.role,
      iat: now.getTime(),
      exp: now.getTime() + 30 * 24 * 60 * 60 * 1000
    });
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const session: AuthSession = {
      token,
      userId: user.id,
      userEmail: user.email,
      role: user.role,
      createdAt: now.toISOString(),
      expiresAt
    };
    db.saveSession(session);

    const publicProfile = AuthService.toPublicProfile(user);
    const response = NextResponse.json({
      success: true,
      user: publicProfile,
      token
    });

    // Set standard HTTP-only session cookie
    response.cookies.set({
      name: 'dedsec_session',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'OAuth callback error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
