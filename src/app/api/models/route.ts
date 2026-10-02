import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';
import { OllamaAdapter } from '@/lib/providers/ollama';
import { scanLocalModelsStore } from '@/lib/models/scanner';
import { LlamafileAdapter } from '@/lib/providers/llamafile';
import { getAuthenticatedUserFromRequest } from '@/lib/auth/auth-service';

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);
    const isAdmin = session?.role === 'admin';
    const userId = session?.userId;

    // 1. Scan local GGUF models in ./models_store (safe on serverless/read-only envs)
    try {
      scanLocalModelsStore();
    } catch (e) {
      // Ignore filesystem errors on read-only serverless environments like Vercel
    }

    const providers = db.getProviders();
    const rawProviders = providers.map((p) => db.getRawProvider(p.id));

    // 2. Check Ollama live status safely
    let ollamaOnline = false;
    try {
      const ollama = new OllamaAdapter();
      const health = await ollama.checkHealth();
      ollamaOnline = Boolean(health.online);

      if (health.online) {
        const liveTags = await ollama.listModels().catch(() => []);
        for (const tag of liveTags) {
          const existing = db.getModels().find((m) => m.id === tag.name && !m.userId);
          if (!existing) {
            db.addOrUpdateModel({
              id: tag.name,
              providerId: 'prov-ollama',
              name: tag.name,
              displayName: tag.name,
              isLocal: true,
              contextLength: 32768,
              parameters: tag.details?.parameter_size || 'Unknown',
              quantization: tag.details?.quantization_level || 'Q4_K_M',
              tags: ['local', 'ollama-installed', 'ready'],
              isLoaded: true
            });
          }
        }
      }
    } catch (e) {
      // Ollama not reachable
    }

    // 3. Compute model availability & capabilities strictly based on authenticated user's scope
    let hasLlamafile = false;
    let llamafileOnline = false;
    try {
      hasLlamafile = Boolean(LlamafileAdapter.getBinaryPath());
      const llamafileHealth = await LlamafileAdapter.checkHealth();
      llamafileOnline = Boolean(llamafileHealth.online);
    } catch (e) {
      // Llamafile not available
    }

  const allDbModels = db.getModels();
  const user = userId ? db.getUserById(userId) : null;
  const userKeys = user?.customApiKeys || {};

  // If flags allow system keys or user is admin, allow system models
  const flags = db.getFeatureFlags();
  const allowSystemKeys = isAdmin || flags.allowStandardUsersSystemKeys !== false;

  const candidateModels = allowSystemKeys
    ? allDbModels.filter((m) => !m.userId || m.userId === userId)
    : allDbModels.filter(
        (m) =>
          m.userId === userId ||
          m.isLocal ||
          m.id.startsWith('local-gguf:') ||
          m.providerId === 'prov-ollama' ||
          m.providerId === 'prov-llamacpp'
      );

  const enrichedModels: any[] = [];

  for (const model of candidateModels) {
    let isAvailable = false;
    let availabilityReason = 'Missing API Key in Settings';
    const rawP = rawProviders.find((rp) => rp?.id === model.providerId);
    const providerFriendlyName = rawP?.name || model.providerName || model.providerId;

    // Check if provider is explicitly deactivated
    if (rawP && rawP.isEnabled === false) {
      continue;
    }

    if (model.id.startsWith('local-gguf:') || model.providerId === 'prov-llamacpp') {
      // Local llamafile / gguf
      if (llamafileOnline || hasLlamafile) {
        isAvailable = true;
        availabilityReason = llamafileOnline ? 'Online (llamafile:8080)' : 'llamafile Available';
      }
    } else if (model.providerId === 'prov-ollama') {
      if (ollamaOnline) {
        isAvailable = true;
        availabilityReason = 'Online (Ollama)';
      }
    } else {
      // Cloud provider: Must have system key OR personal custom key
      const hasSystemKey = Boolean(rawP?.apiKeyEnc && rawP.apiKeyEnc.length > 5);
      const hasUserKey = Boolean(userKeys[model.providerId]);

      if (hasSystemKey || hasUserKey) {
        isAvailable = true;
        availabilityReason = hasSystemKey
          ? `Cloud Key Configured (${providerFriendlyName})`
          : `Personal API Key Active (${providerFriendlyName})`;
      }
    }

    // STRICT REQUIREMENT: Only include models whose API key or local engine is actually configured & present!
    if (!isAvailable) {
      continue;
    }

    // Compute special function & capability tags
    const modelIdLower = model.id.toLowerCase();
    const modelNameLower = (model.displayName || model.name || '').toLowerCase();
    const tagsLower = (model.tags || []).map((t: string) => t.toLowerCase());

    // 1. FREE tag: Local GGUF, OpenRouter :free models, or Gemini Free Tier
    const isFree = Boolean(
      model.isLocal ||
      modelIdLower.includes(':free') ||
      modelNameLower.includes(':free') ||
      modelIdLower.endsWith('-free') ||
      tagsLower.includes('free') ||
      (model.providerId === 'prov-gemini' && (modelIdLower.includes('flash') || modelIdLower.includes('1.5') || modelIdLower.includes('2.0-flash')))
    );

    // 2. VISION tag: Multimodal vision support
    const supportsVision = Boolean(
      model.supportsVision ||
      tagsLower.includes('vision') ||
      tagsLower.includes('multimodal') ||
      modelNameLower.includes('vision') ||
      modelIdLower.includes('vision') ||
      modelIdLower.includes('vl') ||
      modelIdLower.includes('gemini') ||
      modelIdLower.includes('gemma-4-e2b') ||
      modelIdLower.includes('4o')
    );

    // 3. REASONING / THINKING tag: Deep chain of thought
    const isReasoning = Boolean(
      modelIdLower.includes('pro') ||
      modelIdLower.includes('r1') ||
      modelIdLower.includes('thinking') ||
      modelIdLower.includes('thought') ||
      modelIdLower.includes('reasoning') ||
      modelIdLower.includes('o1') ||
      modelIdLower.includes('o3') ||
      modelNameLower.includes('thinking') ||
      tagsLower.includes('reasoning')
    );

    // 4. CODE tag: Programming specialist
    const isCode = Boolean(
      modelIdLower.includes('coder') ||
      modelIdLower.includes('code') ||
      modelIdLower.includes('dev') ||
      modelNameLower.includes('coder') ||
      tagsLower.includes('code')
    );

    // 5. FAST tag: Low latency / flash
    const isFast = Boolean(
      modelIdLower.includes('flash') ||
      modelIdLower.includes('turbo') ||
      modelIdLower.includes('lite') ||
      modelIdLower.includes('mini') ||
      model.parameters === '2B' ||
      tagsLower.includes('fast')
    );

    // 6. LONG CONTEXT tag: 500k+ or 1M+ tokens
    const isLongContext = Boolean(
      (model.contextLength && model.contextLength >= 500000) ||
      (model.description && (model.description.includes('1M') || model.description.includes('1.0M') || model.description.includes('512K')))
    );

    enrichedModels.push({
      ...model,
      providerName: providerFriendlyName,
      isAvailable,
      availabilityReason,
      isFree,
      supportsVision,
      isReasoning,
      isCode,
      isFast,
      isLongContext
    });
  }

  // 4. Prepend Auto Model (Intelligent Multi-Agent Router)
  const autoModel = {
    id: 'auto-agent',
    providerId: 'auto',
    providerName: 'Auto Intelligent Agent',
    name: 'auto-agent',
    displayName: '⚡ Auto (Intelligent Task Analysis & Web Benchmark Router)',
    isLocal: false,
    isAuto: true,
    contextLength: 1048576,
    parameters: 'Dynamic Task Analysis & Benchmark Router',
    tags: ['auto', 'agent', 'smart-routing', 'web-search-benchmarking', 'swe-bench', 'humaneval', 'code', 'vision', 'reasoning'],
    description: 'Intelligently analyzes your task. When coding is detected, searches live SWE-bench & LMSYS benchmarks via web search, matches against all 590+ models in your selector, and automatically locks to the #1 available coding model to complete your task.',
    isAvailable: true,
    availabilityReason: 'Active (Dynamic Multi-Model Agent with Live Web Benchmarking)',
    isFree: true,
    supportsVision: true,
    isReasoning: true,
    isCode: true,
    isFast: true,
    isLongContext: true
  };

  const allResultModels = [autoModel, ...enrichedModels];

  return NextResponse.json({
    models: allResultModels,
    availableCount: allResultModels.length,
    totalCount: allResultModels.length,
    ollamaOnline,
    llamafileOnline,
    hasLlamafile
  });
  } catch (err: unknown) {
    console.error('Error in /api/models GET:', err);
    // Safe resilient fallback returning auto-agent and any raw DB models
    const fallbackAuto = {
      id: 'auto-agent',
      providerId: 'auto',
      providerName: 'Auto Intelligent Agent',
      name: 'auto-agent',
      displayName: '⚡ Auto (Intelligent Task Analysis & Web Benchmark Router)',
      isLocal: false,
      isAuto: true,
      contextLength: 1048576,
      parameters: 'Dynamic Task Analysis & Benchmark Router',
      tags: ['auto', 'agent', 'smart-routing', 'code', 'vision', 'reasoning'],
      description: 'Intelligently analyzes your task and routes to the best available model.',
      isAvailable: true,
      availabilityReason: 'Active (Dynamic Multi-Model Agent)',
      isFree: true,
      supportsVision: true,
      isReasoning: true,
      isCode: true,
      isFast: true,
      isLongContext: true
    };
    return NextResponse.json({
      models: [fallbackAuto],
      availableCount: 1,
      totalCount: 1,
      ollamaOnline: false,
      llamafileOnline: false,
      hasLlamafile: false
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const action = url.searchParams.get('action');

    if (action === 'unload') {
      await LlamafileAdapter.stopServer();
      return NextResponse.json({ success: true, message: 'Model unloaded successfully' });
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      // Empty body
    }

    const model = db.addOrUpdateModel(body as any);
    return NextResponse.json({ model });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error adding model';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, displayName, contextLength, parameters, description, providerId, tags } = body;
    if (!id) {
      return NextResponse.json({ error: 'Model ID is required' }, { status: 400 });
    }

    const existing = db.getModels().find((m) => m.id === id);
    if (!existing) {
      return NextResponse.json({ error: 'Model not found' }, { status: 404 });
    }

    const updated = db.addOrUpdateModel({
      ...existing,
      name: name || existing.name,
      displayName: displayName || existing.displayName,
      contextLength: contextLength ? Number(contextLength) : existing.contextLength,
      parameters: parameters || existing.parameters,
      description: description !== undefined ? description : existing.description,
      providerId: providerId || existing.providerId,
      tags: tags || existing.tags
    });

    return NextResponse.json({ success: true, model: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error updating model';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Model ID is required' }, { status: 400 });
    }

    db.removeModel(id);
    return NextResponse.json({ success: true, message: 'Model removed successfully' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error deleting model';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


