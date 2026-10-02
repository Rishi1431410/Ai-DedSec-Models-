import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth/auth-service';
import { db } from '@/lib/storage';
import fs from 'fs';
import path from 'path';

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

  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action');

  const DB_FILE = path.join(process.cwd(), 'data', 'dedsec_db.json');
  if (!fs.existsSync(DB_FILE)) {
    return NextResponse.json({ error: 'Database file not found' }, { status: 404 });
  }

  // Action: Download Raw Backup
  if (action === 'backup') {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const filename = `dedsec_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    return new NextResponse(raw, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    });
  }

  // Telemetry metadata
  try {
    const stat = fs.statSync(DB_FILE);
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));

    const telemetry = {
      fileSizeBytes: stat.size,
      fileSizeKb: (stat.size / 1024).toFixed(1),
      lastModified: stat.mtime.toISOString(),
      counts: {
        users: parsed.users?.length || 0,
        conversations: parsed.conversations?.length || 0,
        messages: parsed.messages?.length || 0,
        models: parsed.models?.length || 0,
        providers: parsed.providers?.length || 0,
        auditLogs: parsed.auditLogs?.length || 0,
        workspaces: parsed.workspaces?.length || 0,
        scheduledTasks: parsed.scheduledTasks?.length || 0
      }
    };

    return NextResponse.json({ telemetry });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Telemetry read failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = await checkAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { action } = body;

    const DB_FILE = path.join(process.cwd(), 'data', 'dedsec_db.json');
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));

    if (action === 'vacuum') {
      const now = new Date().toISOString();
      const initialSessions = parsed.sessions?.length || 0;
      parsed.sessions = (parsed.sessions || []).filter((s: any) => s.expiresAt > now);
      const cleanedSessions = initialSessions - parsed.sessions.length;

      // Keep only last 1000 audit logs to prevent unbounded growth
      const initialLogs = parsed.auditLogs?.length || 0;
      if (parsed.auditLogs && parsed.auditLogs.length > 1000) {
        parsed.auditLogs = parsed.auditLogs.slice(-1000);
      }
      const trimmedLogs = initialLogs - (parsed.auditLogs?.length || 0);

      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf8');
      db.addAuditLog('DATABASE_VACUUM', {
        admin: admin.email,
        cleanedSessions,
        trimmedLogs
      });

      return NextResponse.json({
        success: true,
        message: `Database optimized. Expired sessions purged: ${cleanedSessions}, logs trimmed: ${trimmedLogs}.`
      });
    }

    if (action === 'clearAuditLogs') {
      parsed.auditLogs = [];
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf8');
      db.addAuditLog('AUDIT_LOGS_CLEARED', { admin: admin.email });
      return NextResponse.json({ success: true, message: 'Audit logs cleared' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Database operation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
