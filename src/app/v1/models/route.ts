import { NextRequest, NextResponse } from 'next/server';
import { authenticateVirtualKey } from '@/lib/gateway/virtual-keys';
import { db } from '@/lib/storage';

export async function GET(req: NextRequest) {
  // Extract Authorization header
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

  // Validate virtual key if present
  if (token) {
    const virtualKey = await authenticateVirtualKey(token);
    if (!virtualKey) {
      return NextResponse.json(
        { error: { message: 'Invalid or revoked Dedsec API Key', type: 'invalid_request_error', code: 'invalid_api_key' } },
        { status: 401 }
      );
    }
  }

  // Fetch all active models
  const providers = db.getProviders();
  const enabledProviderIds = new Set(providers.filter((p) => p.isEnabled !== false).map((p) => p.id));
  const rawModels = db.getModels().filter((m) => m.isLocal || enabledProviderIds.has(m.providerId));

  const formattedModels = [
    {
      id: 'dedsec-auto-router',
      object: 'model',
      created: Math.floor(Date.now() / 1000),
      owned_by: 'dedsec-intelligence',
      permission: [],
      root: 'dedsec-auto-router',
      parent: null
    },
    ...rawModels.map((m) => ({
      id: m.id,
      object: 'model',
      created: Math.floor(Date.now() / 1000),
      owned_by: m.isLocal ? 'dedsec-local' : m.providerId,
      permission: [],
      root: m.id,
      parent: null
    }))
  ];

  return NextResponse.json({
    object: 'list',
    data: formattedModels
  });
}
