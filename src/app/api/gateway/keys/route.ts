import { NextRequest, NextResponse } from 'next/server';
import {
  createVirtualApiKey,
  listVirtualApiKeys,
  revokeVirtualApiKey,
  updateVirtualApiKey,
  getAggregateModelUsage,
  detectBestModelForPurpose,
  VirtualKeyPurpose
} from '@/lib/gateway/virtual-keys';
import { getAuthenticatedUserFromRequest } from '@/lib/auth/auth-service';

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);
    const { searchParams } = new URL(req.url);
    const detectPurpose = searchParams.get('detectPurpose') as VirtualKeyPurpose | null;

    if (detectPurpose) {
      const detected = detectBestModelForPurpose(detectPurpose);
      return NextResponse.json({ success: true, detected });
    }

    if (!session || session.role !== 'admin') {
      // Non-admins do not have access to root virtual gateway keys
      return NextResponse.json({
        keys: [],
        aggregateUsage: {
          totalTokens: 0,
          promptTokens: 0,
          completionTokens: 0,
          requestCount: 0,
          activeModels: []
        },
        isAdmin: false
      });
    }

    const keys = await listVirtualApiKeys();
    const aggregateUsage = await getAggregateModelUsage();
    return NextResponse.json({ keys, aggregateUsage, isAdmin: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch virtual keys';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);
    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { error: 'Security Exception: Root Admin authorization required to create virtual API gateway keys' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      name,
      tokenLimit = 0,
      purpose = 'coding',
      rateLimitRpm = 60,
      monthlyBudgetUsd = 50.0
    } = body;

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'A valid key name is required' }, { status: 400 });
    }

    const validPurpose = (['coding', 'security', 'reasoning', 'fast_copilot', 'general'].includes(purpose)
      ? purpose
      : 'coding') as VirtualKeyPurpose;

    const { virtualKey, rawSecret, detectedModel } = await createVirtualApiKey(
      name.trim(),
      Math.max(0, Number(tokenLimit) || 0),
      validPurpose,
      Number(rateLimitRpm) || 60,
      Number(monthlyBudgetUsd) || 50.0
    );

    return NextResponse.json({
      success: true,
      virtualKey,
      rawSecret,
      detectedModel
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create virtual key';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);
    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { error: 'Security Exception: Root Admin authorization required to modify virtual API gateway keys' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { id, name, tokenLimit, isActive, allowedModels, resetTokens } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Key id is required' }, { status: 400 });
    }

    const updatedKey = await updateVirtualApiKey(id, {
      name,
      tokenLimit: tokenLimit !== undefined ? Number(tokenLimit) : undefined,
      isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      allowedModels,
      resetTokens: Boolean(resetTokens)
    });

    if (!updatedKey) {
      return NextResponse.json({ error: 'Key not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, virtualKey: updatedKey });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update virtual key';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);
    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { error: 'Security Exception: Root Admin authorization required to revoke virtual API gateway keys' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const keyId = searchParams.get('id');

    if (!keyId) {
      return NextResponse.json({ error: 'Key id is required' }, { status: 400 });
    }

    const revoked = await revokeVirtualApiKey(keyId);
    return NextResponse.json({ success: revoked });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to revoke key';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
