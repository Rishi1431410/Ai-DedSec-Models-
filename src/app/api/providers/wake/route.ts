import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';
import { decryptSecret } from '@/lib/crypto';

/**
 * Lightning AI Wake / Health Check Endpoint
 * 
 * Sends a lightweight request to the Lightning AI API to:
 * 1. Verify the API key is still valid
 * 2. Check which models are available  
 * 3. Optionally warm up a specific model by sending a tiny completion request
 * 
 * This acts as a "wake" button — Lightning AI's serverless endpoints
 * may need a warm-up request to reduce cold-start latency.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { providerId, modelName, action } = body;

    const targetId = providerId || 'prov-lightning';
    const provider = db.getRawProvider(targetId);

    if (!provider) {
      return NextResponse.json({
        success: false,
        status: 'NOT_FOUND',
        message: 'Lightning AI provider not configured'
      }, { status: 404 });
    }

    const apiKey = provider.apiKeyEnc ? decryptSecret(provider.apiKeyEnc) : undefined;
    if (!apiKey) {
      return NextResponse.json({
        success: false,
        status: 'NO_KEY',
        message: 'No API key configured for Lightning AI'
      }, { status: 400 });
    }

    const baseUrl = provider.baseUrl.replace(/\/$/, '');
    const startTime = Date.now();

    // Step 1: Check API health by listing models
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    let modelsOnline = false;
    let modelsCount = 0;
    let availableModels: string[] = [];

    try {
      const modelsRes = await fetch(`${baseUrl}/models`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        signal: controller.signal
      });

      if (modelsRes.ok) {
        const data = await modelsRes.json().catch(() => ({}));
        const rawList = data.data || data.models || [];
        modelsOnline = true;
        modelsCount = rawList.length;
        availableModels = rawList
          .map((m: any) => m.id || m.name)
          .filter(Boolean)
          .slice(0, 50);
      }
    } catch (fetchErr) {
      // API unreachable
    }

    clearTimeout(timeout);

    // Step 2: If action is 'warm' and a modelName is provided, send a tiny completion to warm the model
    let warmResult: { warmed: boolean; model?: string; latencyMs?: number; error?: string } | undefined;

    if (action === 'warm' && modelName && modelsOnline) {
      const warmStart = Date.now();
      const warmController = new AbortController();
      const warmTimeout = setTimeout(() => warmController.abort(), 15000);

      try {
        const warmRes = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: modelName,
            messages: [{ role: 'user', content: 'ping' }],
            max_tokens: 1,
            temperature: 0
          }),
          signal: warmController.signal
        });

        clearTimeout(warmTimeout);

        if (warmRes.ok) {
          warmResult = {
            warmed: true,
            model: modelName,
            latencyMs: Date.now() - warmStart
          };
        } else {
          let errorDetail = `HTTP ${warmRes.status}`;
          try {
            const rawText = await warmRes.text();
            try {
              const errJson = JSON.parse(rawText);
              errorDetail = errJson.error?.message || errJson.message || rawText;
            } catch {
              errorDetail = rawText ? `${errorDetail}: ${rawText.trim()}` : errorDetail;
            }
          } catch {
            // ignore
          }
          warmResult = {
            warmed: false,
            model: modelName,
            error: errorDetail,
            latencyMs: Date.now() - warmStart
          };
        }
      } catch (warmErr) {
        clearTimeout(warmTimeout);
        warmResult = {
          warmed: false,
          model: modelName,
          error: warmErr instanceof Error ? warmErr.message : 'Warm-up request failed'
        };
      }
    }

    const totalLatency = Date.now() - startTime;

    // Update provider status in DB
    if (modelsOnline) {
      const rawProv = db.getRawProvider(targetId);
      if (rawProv) {
        rawProv.status = 'ONLINE';
        rawProv.lastChecked = new Date().toISOString();
        db.addOrUpdateProvider(rawProv);
      }
    }

    const studioUrl = 'https://lightning.ai/rishi143y/default-project/studios/dedsec-ai/code';
    const studioName = 'DedSec Ai';

    let message = modelsOnline
      ? `Lightning AI Studio is ONLINE (${totalLatency}ms)`
      : `Studio 'DedSec Ai' is sleeping. Open ${studioUrl} to start machine.`;

    if (warmResult?.warmed) {
      message += ` • ${warmResult.model} warmed (${warmResult.latencyMs}ms)`;
    } else if (warmResult?.error) {
      if (warmResult.error.includes('401') || warmResult.error.toLowerCase().includes('unauthorized')) {
        message = `Studio 'DedSec Ai' needs startup or key verification (Status 401: Unauthorized).`;
      } else {
        message += ` • Notice: ${warmResult.error}`;
      }
    }

    return NextResponse.json({
      success: modelsOnline,
      status: modelsOnline ? 'ONLINE' : 'SLEEPING',
      studioUrl,
      studioName,
      modelsCount,
      availableModels: availableModels.slice(0, 10),
      latencyMs: totalLatency,
      warm: warmResult,
      message
    });
  } catch (err) {
    return NextResponse.json({
      success: false,
      status: 'ERROR',
      studioUrl: 'https://lightning.ai/rishi143y/default-project/studios/dedsec-ai/code',
      message: err instanceof Error ? err.message : 'Wake check failed'
    }, { status: 500 });
  }
}
