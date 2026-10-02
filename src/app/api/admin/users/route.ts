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

  const users = await AuthService.adminListUsers();
  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const admin = await checkAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { action, userId, email, password, name, role, status } = body;

    if (action === 'create') {
      const res = await AuthService.adminCreateUser({ email, password, name, role });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === 'updateRole' && userId && role) {
      const res = await AuthService.adminUpdateRole(userId, role);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === 'toggleStatus' && userId) {
      const res = await AuthService.adminToggleStatus(userId, status);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === 'resetPassword' && userId && password) {
      const res = await AuthService.adminResetPassword(userId, password);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    return NextResponse.json({ error: 'Invalid action or missing parameters' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Admin action failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await checkAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const res = await AuthService.adminDeleteUser(id);
    return NextResponse.json(res, { status: res.success ? 200 : 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Delete failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
