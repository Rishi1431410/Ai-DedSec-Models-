/**
 * DEDSEC AI: Authentication & User Management Service
 * 
 * Provides local-first, highly secure authentication, admin controls,
 * session management, and Supabase integration.
 */

import crypto from 'crypto';
import { db, hashPassword, verifyPassword } from '../storage';
import { UserAccount, UserPublicProfile, AuthSession, UserRole, SystemFeatureFlags } from '../types';
import { createSessionToken, verifySessionToken } from '../crypto';

export class AuthService {
  /**
   * Helper to strip sensitive secrets from UserAccount.
   */
  public static toPublicProfile(user: UserAccount): UserPublicProfile {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      avatar: user.avatar,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt
    };
  }

  /**
   * Authenticate a user by email and password.
   */
  public static async login(
    email: string,
    pass: string
  ): Promise<{ success: boolean; user?: UserPublicProfile; token?: string; error?: string }> {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !pass) {
      return { success: false, error: 'Email and password are required' };
    }

    const user = db.getUserByEmail(cleanEmail);
    if (!user) {
      return { success: false, error: 'Invalid email or password' };
    }

    if (user.status === 'suspended') {
      return { success: false, error: 'Account suspended. Contact administrator.' };
    }

    const isValid = verifyPassword(pass, user.passwordHash, user.salt);
    if (!isValid) {
      return { success: false, error: 'Invalid email or password' };
    }

    // Update login timestamp
    const now = new Date();
    user.lastLoginAt = now.toISOString();
    db.addOrUpdateUser(user);

    // Create session (valid for 30 days)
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

    db.addAuditLog('USER_LOGIN', { userId: user.id, email: user.email, role: user.role });

    return {
      success: true,
      user: this.toPublicProfile(user),
      token
    };
  }

  /**
   * Register a new user account.
   */
  public static async register(
    email: string,
    pass: string,
    name?: string
  ): Promise<{ success: boolean; user?: UserPublicProfile; token?: string; error?: string }> {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !pass) {
      return { success: false, error: 'Email and password are required' };
    }

    if (pass.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters' };
    }

    const flags = db.getFeatureFlags();
    if (!flags.allowPublicRegistration) {
      return { success: false, error: 'Public registration is currently disabled by administrator' };
    }

    const existing = db.getUserByEmail(cleanEmail);
    if (existing) {
      return { success: false, error: 'An account with this email already exists' };
    }

    const { hash, salt } = hashPassword(pass);
    const now = new Date();

    const newUser: UserAccount = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      name: (name || cleanEmail.split('@')[0]).trim(),
      role: 'user', // Default role for public registration
      passwordHash: hash,
      salt,
      status: 'active',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      lastLoginAt: now.toISOString()
    };

    db.addOrUpdateUser(newUser);

    // Create session (use encrypted stateless token so it survives serverless cold starts)
    const token = createSessionToken({
      userId: newUser.id,
      userEmail: newUser.email,
      role: newUser.role,
      iat: now.getTime(),
      exp: now.getTime() + 30 * 24 * 60 * 60 * 1000
    });
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const session: AuthSession = {
      token,
      userId: newUser.id,
      userEmail: newUser.email,
      role: newUser.role,
      createdAt: now.toISOString(),
      expiresAt
    };
    db.saveSession(session);

    db.addAuditLog('USER_REGISTER', { userId: newUser.id, email: newUser.email });

    return {
      success: true,
      user: this.toPublicProfile(newUser),
      token
    };
  }

  /**
   * Validate a session token and return the current user profile.
   */
  /**
   * Validate a session token and return the current user profile.
   */
  public static async verifySession(
    token?: string
  ): Promise<{ authenticated: boolean; user?: UserPublicProfile; session?: AuthSession }> {
    if (!token) {
      return { authenticated: false };
    }

    // 1. Try in-memory / stateful session first
    const session = db.getSession(token);
    if (session) {
      const user = db.getUserById(session.userId);
      if (user && user.status !== 'suspended') {
        return {
          authenticated: true,
          user: this.toPublicProfile(user),
          session
        };
      }
    }

    // 2. Fallback: Verify stateless encrypted token (vital for serverless cold-starts & container recycles)
    const payload = verifySessionToken(token);
    if (payload && payload.userId) {
      // Find user by ID or email
      let user = db.getUserById(payload.userId) || db.getUserByEmail(payload.userEmail);
      if (user && user.status !== 'suspended') {
        const restoredSession: AuthSession = {
          token,
          userId: user.id,
          userEmail: user.email,
          role: user.role,
          createdAt: new Date(payload.iat || Date.now()).toISOString(),
          expiresAt: new Date(payload.exp || Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        };
        // Re-cache session in local memory (ignore errors on read-only fs)
        try { db.saveSession(restoredSession); } catch { /* read-only fs */ }
        return {
          authenticated: true,
          user: this.toPublicProfile(user),
          session: restoredSession
        };
      }
    }

    return { authenticated: false };
  }

  /**
   * Terminate a session.
   */
  public static async logout(token?: string): Promise<boolean> {
    if (token) {
      db.deleteSession(token);
      return true;
    }
    return false;
  }

  /**
   * Admin: List all users with activity metrics.
   */
  public static async adminListUsers(): Promise<
    Array<UserPublicProfile & { conversationsCount: number }>
  > {
    const users = db.getUsers();
    const allConvs = db.getUserConversations(undefined, true);

    return users.map((u) => {
      const userConvs = allConvs.filter((c) => c.userId === u.id || (!c.userId && u.role === 'admin'));
      return {
        ...this.toPublicProfile(u),
        conversationsCount: userConvs.length
      };
    });
  }

  /**
   * Admin: Create a new user manually.
   */
  public static async adminCreateUser(params: {
    email: string;
    password: string;
    name?: string;
    role?: UserRole;
  }): Promise<{ success: boolean; user?: UserPublicProfile; error?: string }> {
    const cleanEmail = (params.email || '').trim().toLowerCase();
    if (!cleanEmail || !params.password) {
      return { success: false, error: 'Email and password are required' };
    }

    const existing = db.getUserByEmail(cleanEmail);
    if (existing) {
      return { success: false, error: 'User already exists' };
    }

    const { hash, salt } = hashPassword(params.password);
    const now = new Date().toISOString();

    const newUser: UserAccount = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      name: (params.name || cleanEmail.split('@')[0]).trim(),
      role: params.role || 'user',
      passwordHash: hash,
      salt,
      status: 'active',
      createdAt: now,
      updatedAt: now
    };

    db.addOrUpdateUser(newUser);
    db.addAuditLog('ADMIN_USER_CREATE', { userId: newUser.id, email: newUser.email, role: newUser.role });

    return { success: true, user: this.toPublicProfile(newUser) };
  }

  /**
   * Admin: Update user role (e.g. promote to admin or demote).
   */
  public static async adminUpdateRole(
    userId: string,
    role: UserRole
  ): Promise<{ success: boolean; user?: UserPublicProfile; error?: string }> {
    const user = db.getUserById(userId);
    if (!user) {
      return { success: false, error: 'User not found' };
    }

    // Safety: prevent demoting the root admin1410zx@gmail.com
    if (user.email.toLowerCase() === 'admin1410zx@gmail.com' && role !== 'admin') {
      return { success: false, error: 'Cannot demote the primary root administrator account' };
    }

    user.role = role;
    db.addOrUpdateUser(user);
    db.addAuditLog('ADMIN_USER_ROLE_UPDATE', { userId, newRole: role });

    return { success: true, user: this.toPublicProfile(user) };
  }

  /**
   * Admin: Suspend or activate a user account.
   */
  public static async adminToggleStatus(
    userId: string,
    status?: 'active' | 'suspended'
  ): Promise<{ success: boolean; user?: UserPublicProfile; error?: string }> {
    const user = db.getUserById(userId);
    if (!user) {
      return { success: false, error: 'User not found' };
    }

    if (user.email.toLowerCase() === 'admin1410zx@gmail.com') {
      return { success: false, error: 'Cannot suspend the primary root administrator account' };
    }

    user.status = status || (user.status === 'active' ? 'suspended' : 'active');
    db.addOrUpdateUser(user);
    db.addAuditLog('ADMIN_USER_STATUS_UPDATE', { userId, status: user.status });

    return { success: true, user: this.toPublicProfile(user) };
  }

  /**
   * Admin: Reset a user's password.
   */
  public static async adminResetPassword(
    userId: string,
    newPass: string
  ): Promise<{ success: boolean; error?: string }> {
    if (!newPass || newPass.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters' };
    }

    const user = db.getUserById(userId);
    if (!user) {
      return { success: false, error: 'User not found' };
    }

    const { hash, salt } = hashPassword(newPass);
    user.passwordHash = hash;
    user.salt = salt;
    user.updatedAt = new Date().toISOString();
    db.addOrUpdateUser(user);

    db.addAuditLog('ADMIN_USER_PASSWORD_RESET', { userId, email: user.email });
    return { success: true };
  }

  /**
   * Admin: Delete a user account.
   */
  public static async adminDeleteUser(userId: string): Promise<{ success: boolean; error?: string }> {
    const user = db.getUserById(userId);
    if (!user) {
      return { success: false, error: 'User not found' };
    }

    if (user.email.toLowerCase() === 'admin1410zx@gmail.com') {
      return { success: false, error: 'Cannot delete the primary root administrator account' };
    }

    const deleted = db.deleteUser(userId);
    db.addAuditLog('ADMIN_USER_DELETE', { userId, email: user.email });
    return { success: deleted };
  }

  /**
   * Admin: Aggregated system and user stats.
   */
  public static async adminGetStats(): Promise<{
    totalUsers: number;
    adminCount: number;
    activeUsersCount: number;
    totalConversations: number;
    totalMessages: number;
    totalRuns: number;
    totalTokens: number;
    totalModels: number;
    activeProviders: number;
    featureFlags: SystemFeatureFlags;
  }> {
    const users = db.getUsers();
    const convs = db.getUserConversations(undefined, true);
    const messages = db.getMessages();
    const runs = db.getRuns();
    const usage = db.getAllUsage();
    const models = db.getModels();
    const providers = db.getProviders();
    const flags = db.getFeatureFlags();

    const totalTokens = usage.reduce((acc, u) => acc + (u.totalTokens || 0), 0);
    const activeProviders = providers.filter((p) => p.isEnabled).length;

    return {
      totalUsers: users.length,
      adminCount: users.filter((u) => u.role === 'admin').length,
      activeUsersCount: users.filter((u) => u.status === 'active').length,
      totalConversations: convs.length,
      totalMessages: messages.length,
      totalRuns: runs.length,
      totalTokens,
      totalModels: models.length,
      activeProviders,
      featureFlags: flags
    };
  }
}

/**
 * Standalone helper to extract the auth token from a Next.js request
 * and return verified session details. Used by API route guards.
 */
export async function getAuthenticatedUserFromRequest(
  req: { cookies: { get: (name: string) => { value: string } | undefined }; headers: { get: (name: string) => string | null } }
): Promise<{ userId: string; role: string; email: string } | null> {
  try {
    const tokenFromCookie = req.cookies.get('dedsec_session')?.value;
    const authHeader = req.headers.get('authorization');
    const tokenFromHeader = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;

    const token = tokenFromCookie || tokenFromHeader;
    if (!token) return null;

    const result = await AuthService.verifySession(token);
    if (!result.authenticated || !result.user || !result.session) return null;

    return {
      userId: result.session.userId,
      role: result.user.role,
      email: result.user.email
    };
  } catch {
    return null;
  }
}
