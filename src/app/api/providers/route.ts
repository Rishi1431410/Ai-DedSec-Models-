import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';
import { encryptSecret, decryptSecret, maskSecret } from '@/lib/crypto';
import { OllamaAdapter } from '@/lib/providers/ollama';
import { OpenAICompatibleAdapter } from '@/lib/providers/openai';
import { syncProviderModels } from '@/lib/providers/model-syncer';
import { listVirtualApiKeys } from '@/lib/gateway/virtual-keys';
import { getAuthenticatedUserFromRequest } from '@/lib/auth/auth-service';

export async function GET(req: NextRequest) {
  const session = await getAuthenticatedUserFromRequest(req);
  const isAdmin = session?.role === 'admin';
  const userId = session?.userId;

  const providers = db.getProviders();
  const allModels = db.getModels();
  const allUsage = db.getAllUsage();

  // If standard non-admin user, return providers scoped to their own customApiKeys and models
  if (!isAdmin && userId) {
    const user = db.getUserById(userId);
    const userKeys = user?.customApiKeys || {};
    const userModels = db.getUserModels(userId);

    const userEnrichedProviders = providers.map((p) => {
      const pUserEncKey = userKeys[p.id];
      let userKeyMasked: string | undefined = undefined;
      let hasUserKey = false;

      if (pUserEncKey) {
        try {
          const dec = decryptSecret(pUserEncKey);
          userKeyMasked = maskSecret(dec);
          hasUserKey = true;
        } catch {}
      } else if (p.apiKeyMasked) {
        userKeyMasked = p.apiKeyMasked;
      }

      // If user has personal models, use them; otherwise inherit system models for this provider
      const personalModels = userModels.filter((m) => m.providerId === p.id);
      const effectiveModels = personalModels.length > 0
        ? personalModels
        : allModels.filter((m) => m.providerId === p.id && !m.userId);

      const modelsList = effectiveModels.map((m) => {
        const idLower = m.id.toLowerCase();
        const nameLower = (m.displayName || m.name || '').toLowerCase();
        return {
          id: m.id,
          name: m.name,
          displayName: m.displayName || m.name,
          contextLength: m.contextLength,
          parameters: m.parameters,
          isLoaded: m.isLoaded,
          isCode: idLower.includes('code') || idLower.includes('coder') || nameLower.includes('code'),
          isReasoning: idLower.includes('reason') || idLower.includes('r1') || idLower.includes('o1') || idLower.includes('o3')
        };
      });

      return {
        ...p,
        apiKeyMasked: userKeyMasked,
        hasSystemKey: Boolean(p.apiKeyMasked),
        hasUserKey,
        isAdminManaged: false,
        isEnabled: p.isEnabled !== false && (hasUserKey || Boolean(p.apiKeyMasked) || p.isLocal),
        modelsCount: effectiveModels.length,
        tokensUsed: 0,
        promptTokensUsed: 0,
        completionTokensUsed: 0,
        requestCount: 0,
        models: modelsList
      };
    });

    return NextResponse.json({ providers: userEnrichedProviders, isAdmin: false });
  }

  // Aggregate token usage recorded across virtual IDE keys
  const virtualKeysModelUsage: Record<string, { promptTokens: number; completionTokens: number; totalTokens: number; requestCount: number }> = {};
  try {
    const vkeys = await listVirtualApiKeys();
    for (const vk of vkeys) {
      if (vk.modelUsage) {
        for (const [mId, stat] of Object.entries(vk.modelUsage)) {
          if (!virtualKeysModelUsage[mId]) {
            virtualKeysModelUsage[mId] = { promptTokens: 0, completionTokens: 0, totalTokens: 0, requestCount: 0 };
          }
          virtualKeysModelUsage[mId].promptTokens += stat.promptTokens || 0;
          virtualKeysModelUsage[mId].completionTokens += stat.completionTokens || 0;
          virtualKeysModelUsage[mId].totalTokens += stat.totalTokens || 0;
          virtualKeysModelUsage[mId].requestCount += stat.requestCount || 0;
        }
      }
    }
  } catch {}

  const enrichedProviders = providers.map((p) => {
    // 1. Gather all models associated with this provider
    const pModels = allModels.filter((m) => m.providerId === p.id && !m.userId);
    const pModelIds = new Set(pModels.map((m) => m.id));

    // 2. Compute token metrics from dedsec workspace usage logs
    let promptTokensUsed = 0;
    let completionTokensUsed = 0;
    let tokensUsed = 0;
    let requestCount = 0;

    for (const u of allUsage) {
      const matchProvider = u.provider === p.name || u.provider === p.id;
      const matchModel = pModelIds.has(u.model);
      if (matchProvider || matchModel) {
        promptTokensUsed += u.inputTokens || 0;
        completionTokensUsed += u.outputTokens || 0;
        tokensUsed += u.totalTokens || 0;
        requestCount += 1;
      }
    }

    // 3. Add tokens from virtual IDE keys for models mapped to this provider
    for (const mId of pModelIds) {
      const vStat = virtualKeysModelUsage[mId];
      if (vStat) {
        promptTokensUsed += vStat.promptTokens;
        completionTokensUsed += vStat.completionTokens;
        tokensUsed += vStat.totalTokens;
        requestCount += vStat.requestCount;
      }
    }

    // 4. Lightweight model summary list for UI preview
    const modelsList = pModels.map((m) => {
      const idLower = m.id.toLowerCase();
      const nameLower = (m.displayName || m.name || '').toLowerCase();
      return {
        id: m.id,
        name: m.name,
        displayName: m.displayName || m.name,
        contextLength: m.contextLength,
        parameters: m.parameters,
        isLoaded: m.isLoaded,
        isCode: idLower.includes('code') || idLower.includes('coder') || nameLower.includes('code'),
        isReasoning: idLower.includes('reason') || idLower.includes('r1') || idLower.includes('o1') || idLower.includes('o3') || idLower.includes('deepseek-r1')
      };
    });

    return {
      ...p,
      apiKeyMasked: isAdmin ? p.apiKeyMasked : undefined,
      hasSystemKey: Boolean(p.apiKeyMasked),
      isAdminManaged: true,
      isEnabled: p.isEnabled !== false,
      modelsCount: pModels.length,
      tokensUsed,
      promptTokensUsed,
      completionTokensUsed,
      requestCount,
      models: modelsList
    };
  });

  return NextResponse.json({ providers: enrichedProviders, isAdmin });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const { action, id, name, type, baseUrl, apiKey, isEnabled, isDefault } = body;
    const targetId = id || body.providerId;

    // Test connection action — allowed for both admins and standard users
    if (action === 'test') {
      const startTime = Date.now();
      const existingProv = targetId ? db.getRawProvider(targetId) : undefined;
      const targetBaseUrl = baseUrl || existingProv?.baseUrl || 'https://api.openai.com/v1';
      const targetType = type || existingProv?.type || 'openai-compatible';

      let testKey = apiKey;
      if (!testKey && targetId) {
        if (session.role !== 'admin') {
          testKey = db.getUserCustomApiKey(session.userId, targetId);
        } else if (existingProv?.apiKeyEnc) {
          try {
            testKey = decryptSecret(existingProv.apiKeyEnc);
          } catch {}
        }
      }

      if (targetType === 'ollama') {
        const ollama = new OllamaAdapter(targetBaseUrl);
        const health = await ollama.checkHealth();
        const latency = Date.now() - startTime;
        return NextResponse.json({
          online: health.online,
          version: health.version,
          latencyMs: latency,
          message: health.online ? `Connected to Ollama ${health.version}` : 'Could not reach Ollama at this endpoint'
        });
      } else {
        const adapter = new OpenAICompatibleAdapter(targetBaseUrl, testKey);
        const health = await adapter.checkHealth();
        const latency = Date.now() - startTime;
        return NextResponse.json({
          online: health.online,
          modelsCount: health.modelsCount,
          latencyMs: latency,
          message: health.online ? `Connected successfully (${health.modelsCount} models available)` : (health.error || 'Failed to connect to endpoint')
        });
      }
    }

    // Standard User Key & Provider Management (isolated per user account)
    if (session.role !== 'admin') {
      if (action === 'delete' && id) {
        db.removeUserCustomApiKey(session.userId, id);
        return NextResponse.json({ success: true, message: 'API key removed from your account' });
      }

      if (action === 'toggleActive' && id) {
        // Toggle provider preference for this user
        return NextResponse.json({
          success: true,
          id,
          isEnabled: isEnabled !== undefined ? Boolean(isEnabled) : true,
          message: isEnabled ? 'Provider active for your account' : 'Provider paused for your account'
        });
      }

      if (action === 'sync' && id) {
        const userKey = db.getUserCustomApiKey(session.userId, id);
        if (!userKey) {
          return NextResponse.json({ error: 'Please enter and save your personal API key first' }, { status: 400 });
        }
        const syncResult = await syncProviderModels(id, userKey, session.userId);
        return NextResponse.json(syncResult);
      }

      if (id && typeof apiKey === 'string') {
        const cleanKey = apiKey.trim();
        if (!cleanKey) {
          db.removeUserCustomApiKey(session.userId, id);
          return NextResponse.json({ success: true, message: 'API key removed' });
        }
        db.setUserCustomApiKey(session.userId, id, cleanKey);
        const syncResult = await syncProviderModels(id, cleanKey, session.userId).catch(() => null);
        const count = syncResult?.count || 0;
        return NextResponse.json({
          success: true,
          message: count > 0 ? `API key saved! Synced ${count} models for your account.` : 'API key saved.',
          count
        });
      }

      // If user is adding a custom provider endpoint for themselves
      if (name && baseUrl) {
        const customId = id || `prov-user-${Date.now()}`;
        if (apiKey) {
          db.setUserCustomApiKey(session.userId, customId, apiKey.trim());
        }
        return NextResponse.json({
          success: true,
          message: 'Personal provider configured',
          provider: { id: customId, name, baseUrl, type: type || 'openai-compatible', isEnabled: true }
        });
      }

      return NextResponse.json({ success: true, message: 'Settings saved' });
    }

    // Activation / Deactivation toggle action (Admin Global)
    if (action === 'toggleActive' && id) {
      const provider = db.getRawProvider(id);
      if (!provider) {
        return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
      }
      const newEnabled = isEnabled !== undefined ? Boolean(isEnabled) : !(provider.isEnabled !== false);
      provider.isEnabled = newEnabled;
      db.addOrUpdateProvider(provider);
      db.addAuditLog('PROVIDER_TOGGLE_ACTIVE', { providerId: id, isEnabled: newEnabled });
      return NextResponse.json({
        success: true,
        id,
        isEnabled: newEnabled,
        message: newEnabled ? `Provider ${provider.name} activated` : `Provider ${provider.name} deactivated (models paused)`
      });
    }

    // Explicit Sync action
    if (action === 'sync' && id) {
      const syncResult = await syncProviderModels(id);
      return NextResponse.json(syncResult);
    }

    // Delete provider action
    if (action === 'delete' && id) {
      db.deleteProvider(id);
      db.addAuditLog('PROVIDER_DELETE', { providerId: id });
      return NextResponse.json({ success: true, message: 'Provider deleted' });
    }

    // Save/Update provider (Admin Global)
    const existing = id ? db.getRawProvider(id) : undefined;
    const apiKeyEnc = apiKey ? encryptSecret(apiKey) : existing?.apiKeyEnc;

    const providerData = {
      id: id || `prov-${Date.now()}`,
      name: name || existing?.name || 'Custom Provider',
      type: type || existing?.type || 'openai-compatible',
      baseUrl: baseUrl || existing?.baseUrl || 'https://api.openai.com/v1',
      apiKeyEnc,
      isEnabled: isEnabled ?? existing?.isEnabled ?? true,
      isDefault: isDefault ?? existing?.isDefault ?? false,
      isLocal: (type || existing?.type) === 'ollama' || (type || existing?.type) === 'llamacpp' || ((baseUrl || existing?.baseUrl) && ((baseUrl || existing?.baseUrl).includes('localhost') || (baseUrl || existing?.baseUrl).includes('127.0.0.1'))),
      status: existing?.status || 'ONLINE' as const,
      lastChecked: new Date().toISOString()
    };

    db.addOrUpdateProvider(providerData);
    db.addAuditLog('PROVIDER_SAVE', { providerId: providerData.id, name: providerData.name, type: providerData.type });

    // Automatically sync models for this provider
    let syncedCount = 0;
    if (providerData.isEnabled && (providerData.apiKeyEnc || providerData.isLocal)) {
      const syncResult = await syncProviderModels(providerData.id).catch(() => null);
      if (syncResult && syncResult.success) {
        syncedCount = syncResult.count;
      }
    }

    return NextResponse.json({ success: true, provider: providerData, syncedCount });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Provider operation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);

    // If not logged in, allow testing provider connectivity (read-only ping) without modifying DB or throwing 401
    if (!session) {
      const url = new URL(req.url);
      let id = url.searchParams.get('id');
      let body: Record<string, unknown> | null = null;
      try {
        body = await req.json();
        if (!id && body?.id && typeof body.id === 'string') id = body.id;
      } catch {}

      if (!id) {
        return NextResponse.json({ error: 'id parameter required' }, { status: 400 });
      }

      const provider = db.getRawProvider(id);
      if (!provider) {
        return NextResponse.json({ error: 'Provider not found', success: false }, { status: 404 });
      }

      const systemDecryptedKey = provider.apiKeyEnc ? decryptSecret(provider.apiKeyEnc) : undefined;
      const rawApiKey = (body?.apiKey as string)?.trim() || systemDecryptedKey;
      const testBaseUrl = (body?.baseUrl as string) || provider.baseUrl;
      const testType = (body?.type as string) || provider.type;

      let isOnline = false;
      let message = '';
      let modelsCount = 0;
      const startTime = Date.now();

      if (testType === 'ollama') {
        const ollama = new OllamaAdapter(testBaseUrl);
        const health = await ollama.checkHealth();
        isOnline = health.online;
        message = health.online ? `Connected to Ollama ${health.version || 'Engine'}` : 'Could not reach Ollama';
      } else {
        const adapter = new OpenAICompatibleAdapter(testBaseUrl, rawApiKey);
        const health = await adapter.checkHealth();
        isOnline = health.online;
        modelsCount = health.modelsCount || 0;
        message = health.online
          ? `Connected successfully (${modelsCount} models detected)`
          : (health.error || 'Failed to connect: please verify API key');
      }

      const latencyMs = Date.now() - startTime;
      return NextResponse.json({
        success: isOnline,
        message,
        latencyMs,
        provider: {
          ...provider,
          apiKeyMasked: rawApiKey ? maskSecret(rawApiKey) : undefined,
          apiKeyEnc: undefined
        }
      });
    }

    // Standard User Testing: Tests against their personal API key and syncs models if valid
    if (session.role !== 'admin') {
      const url = new URL(req.url);
      let id = url.searchParams.get('id');
      let body: Record<string, unknown> | null = null;
      try {
        body = await req.json();
        if (!id && body?.id && typeof body.id === 'string') id = body.id;
      } catch {}

      if (!id) {
        return NextResponse.json({ error: 'id parameter required' }, { status: 400 });
      }

      const provider = db.getRawProvider(id);
      if (!provider) {
        return NextResponse.json({ error: 'Provider not found', success: false }, { status: 404 });
      }

      const userCustomKey = db.getUserCustomApiKey(session.userId, id);
      const systemDecryptedKey = provider.apiKeyEnc ? decryptSecret(provider.apiKeyEnc) : undefined;
      const rawApiKey = (body?.apiKey as string)?.trim() || userCustomKey || systemDecryptedKey;
      const testBaseUrl = (body?.baseUrl as string) || provider.baseUrl;
      const testType = (body?.type as string) || provider.type;

      let isOnline = false;
      let message = '';
      let modelsCount = 0;
      const startTime = Date.now();

      if (testType === 'ollama') {
        const ollama = new OllamaAdapter(testBaseUrl);
        const health = await ollama.checkHealth();
        isOnline = health.online;
        message = health.online ? `Connected to Ollama ${health.version || 'Engine'}` : 'Could not reach Ollama';
      } else {
        const adapter = new OpenAICompatibleAdapter(testBaseUrl, rawApiKey);
        const health = await adapter.checkHealth();
        isOnline = health.online;
        modelsCount = health.modelsCount || 0;
        message = health.online
          ? `Connected successfully (${modelsCount} models detected)`
          : (health.error || 'Failed to connect: please verify your API key');
      }

      const latencyMs = Date.now() - startTime;

      if (isOnline && rawApiKey) {
        db.setUserCustomApiKey(session.userId, id, rawApiKey);
        const syncResult = await syncProviderModels(id, rawApiKey, session.userId).catch(() => null);
        if (syncResult && syncResult.success) {
          message = `${message} • ${syncResult.count} models synced for your account`;
        }
      }

      return NextResponse.json({
        success: isOnline,
        message,
        latencyMs,
        provider: {
          ...provider,
          apiKeyMasked: rawApiKey ? maskSecret(rawApiKey) : undefined,
          apiKeyEnc: undefined
        }
      });
    }

    const url = new URL(req.url);
    let id = url.searchParams.get('id');

    let body: Record<string, unknown> | null = null;
    try {
      body = await req.json();
      if (!id && body?.id && typeof body.id === 'string') {
        id = body.id;
      }
    } catch {
      // Body is optional when testing via query param
    }

    if (!id) {
      return NextResponse.json({ error: 'id parameter required' }, { status: 400 });
    }

    const provider = db.getRawProvider(id);
    if (!provider) {
      return NextResponse.json({ error: 'Provider not found', success: false }, { status: 404 });
    }

    // Apply any edits passed in body
    if (body) {
      if (typeof body.name === 'string' && body.name.trim()) provider.name = body.name.trim();
      if (typeof body.baseUrl === 'string' && body.baseUrl.trim()) provider.baseUrl = body.baseUrl.trim();
      if (typeof body.type === 'string' && body.type.trim()) provider.type = body.type.trim() as any;
      if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
        provider.apiKeyEnc = encryptSecret(body.apiKey.trim());
      }
      if (typeof body.isEnabled === 'boolean') provider.isEnabled = body.isEnabled;
    }

    const startTime = Date.now();
    let isOnline = false;
    let message = '';
    let modelsCount = 0;

    // Use either explicitly passed apiKey in body or the decrypted saved key
    const rawApiKey = (body?.apiKey as string) || (provider.apiKeyEnc ? decryptSecret(provider.apiKeyEnc) : undefined);
    const testBaseUrl = (body?.baseUrl as string) || provider.baseUrl;
    const testType = (body?.type as string) || provider.type;

    if (testType === 'ollama') {
      const ollama = new OllamaAdapter(testBaseUrl);
      const health = await ollama.checkHealth();
      isOnline = health.online;
      message = health.online
        ? `Connected to Ollama ${health.version || 'Engine'}`
        : 'Could not reach Ollama at this endpoint';
    } else {
      const adapter = new OpenAICompatibleAdapter(testBaseUrl, rawApiKey);
      const health = await adapter.checkHealth();
      isOnline = health.online;
      modelsCount = health.modelsCount || 0;
      message = health.online
        ? `Connected successfully (${modelsCount} models detected)`
        : (health.error || 'Failed to connect to endpoint or invalid API key');
    }

    const latencyMs = Date.now() - startTime;
    const newStatus = isOnline ? 'ONLINE' : 'OFFLINE';

    provider.status = newStatus;
    provider.lastChecked = new Date().toISOString();
    const updated = db.addOrUpdateProvider(provider);

    let syncedCount = 0;
    if (isOnline) {
      const syncResult = await syncProviderModels(provider.id).catch(() => null);
      if (syncResult && syncResult.success) {
        syncedCount = syncResult.count;
        message = `${message} • ${syncedCount} models synced to workspace`;
      }
    }

    return NextResponse.json({
      success: isOnline,
      message,
      latencyMs,
      syncedCount,
      provider: updated
        ? {
            ...updated,
            apiKeyMasked: updated.apiKeyEnc ? maskSecret(updated.apiKeyEnc) : undefined,
            apiKeyEnc: undefined
          }
        : provider
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Provider test failed';
    return NextResponse.json({ error: message, success: false }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id parameter required' }, { status: 400 });
    }

    if (session.role !== 'admin') {
      db.removeUserCustomApiKey(session.userId, id);
      return NextResponse.json({ success: true, message: 'Provider key removed from your account' });
    }

    db.deleteProvider(id);
    db.addAuditLog('PROVIDER_DELETE', { providerId: id });
    return NextResponse.json({ success: true, message: 'Provider deleted successfully' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Provider delete failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
