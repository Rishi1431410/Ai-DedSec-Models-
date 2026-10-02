import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';
import { decryptSecret } from '@/lib/crypto';
import { ModelRecord, DetectedModel } from '@/lib/types';
export type { DetectedModel };

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { providerId, providerType, apiKey, baseUrl, saveToWorkspace = true } = body;

    // Resolve key: either passed in body or decrypt from stored provider
    let resolvedKey = apiKey;
    let resolvedBaseUrl = baseUrl;
    let providerName = 'Cloud Provider';

    if (providerId) {
      const rawProv = db.getRawProvider(providerId);
      if (rawProv) {
        providerName = rawProv.name;
        if (!resolvedBaseUrl) resolvedBaseUrl = rawProv.baseUrl;
        if (!resolvedKey && rawProv.apiKeyEnc) {
          resolvedKey = decryptSecret(rawProv.apiKeyEnc);
        }
      }
    }

    if (!resolvedKey && providerType !== 'custom' && !resolvedBaseUrl?.includes('localhost')) {
      return NextResponse.json(
        { error: 'API Key is required to detect models for this provider' },
        { status: 400 }
      );
    }

    const detectedModels: DetectedModel[] = [];
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      if (providerId === 'prov-lightning') {
        detectedModels.push(
          {
            id: 'lightning-qwen-coder',
            displayName: 'Qwen 2.5 Coder 7B (DedSec Studio)',
            providerId: 'prov-lightning',
            providerName: 'Lightning AI Studio (DedSec Ai)',
            contextLength: 32768,
            tags: ['lightning', 'qwen', 'code', 'studio'],
            description: 'Hosted on your Lightning AI Studio (DedSec Ai). High-performance coding and syntax analysis.',
            isVision: false,
            isCoding: true,
            isReasoning: false
          },
          {
            id: 'lightning-qwen-27b',
            displayName: 'Qwen 3.8 27B Uncensored (DedSec Studio)',
            providerId: 'prov-lightning',
            providerName: 'Lightning AI Studio (DedSec Ai)',
            contextLength: 32768,
            tags: ['lightning', 'qwen', 'uncensored', 'studio'],
            description: 'Hosted on your Lightning AI Studio (DedSec Ai). Zero-refusal unrestricted reasoning.',
            isVision: false,
            isCoding: false,
            isReasoning: true
          },
          {
            id: 'lightning-deepseek-v4',
            displayName: 'DeepSeek V4.1 Flash (DedSec Studio)',
            providerId: 'prov-lightning',
            providerName: 'Lightning AI Studio (DedSec Ai)',
            contextLength: 131072,
            tags: ['lightning', 'deepseek', 'fast', 'studio'],
            description: 'Hosted on your Lightning AI Studio (DedSec Ai). Ultra-low latency reasoning and chat.',
            isVision: false,
            isCoding: true,
            isReasoning: true
          }
        );
      } else if (providerType === 'gemini' || resolvedBaseUrl?.includes('generativelanguage.googleapis.com')) {
        // Google Gemini Models API
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${resolvedKey}`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Gemini API returned HTTP ${res.status}: ${await res.text()}`);
        }
        const data = await res.json();
        for (const m of data.models || []) {
          const modelId = m.name?.replace(/^models\//, '') || m.name;
          const isVision = m.supportedGenerationMethods?.includes('generateContent') || false;
          detectedModels.push({
            id: modelId,
            displayName: m.displayName || modelId,
            providerId: providerId || 'prov-gemini',
            providerName: 'Google Gemini',
            contextLength: m.inputTokenLimit || 128000,
            tags: ['google', 'cloud', isVision ? 'vision' : 'text'],
            description: m.description,
            isVision,
            isCoding: true,
            isReasoning: modelId.includes('pro') || modelId.includes('2.0')
          });
        }
      } else if (providerType === 'anthropic' || resolvedBaseUrl?.includes('anthropic.com')) {
        // Anthropic Models API
        const res = await fetch('https://api.anthropic.com/v1/models', {
          headers: {
            'x-api-key': resolvedKey,
            'anthropic-version': '2023-06-01'
          },
          signal: controller.signal
        });
        if (!res.ok) {
          // Standard Anthropic models fallback if endpoint restricted
          detectedModels.push(
            {
              id: 'claude-3-5-sonnet-20241022',
              displayName: 'Claude 3.5 Sonnet (Latest)',
              providerId: providerId || 'prov-anthropic',
              providerName: 'Anthropic',
              contextLength: 200000,
              tags: ['anthropic', 'flagship', 'vision', 'coding'],
              description: 'Most intelligent Claude model for complex coding and reasoning.',
              isVision: true,
              isCoding: true,
              isReasoning: true
            },
            {
              id: 'claude-3-5-haiku-20241022',
              displayName: 'Claude 3.5 Haiku',
              providerId: providerId || 'prov-anthropic',
              providerName: 'Anthropic',
              contextLength: 200000,
              tags: ['anthropic', 'fast', 'low-cost'],
              description: 'Ultra-fast, responsive model for high-frequency queries.',
              isVision: true,
              isCoding: true,
              isReasoning: false
            }
          );
        } else {
          const data = await res.json();
          for (const m of data.data || []) {
            detectedModels.push({
              id: m.id,
              displayName: m.display_name || m.id,
              providerId: providerId || 'prov-anthropic',
              providerName: 'Anthropic',
              contextLength: 200000,
              tags: ['anthropic', 'cloud'],
              isVision: m.id.includes('sonnet') || m.id.includes('opus'),
              isCoding: true,
              isReasoning: true
            });
          }
        }
      } else {
        // OpenAI, Groq, OpenRouter, DeepSeek, Mistral, and any OpenAI-compatible endpoint
        let endpoint = resolvedBaseUrl ? `${resolvedBaseUrl.replace(/\/$/, '')}/models` : 'https://api.openai.com/v1/models';
        
        const headers: Record<string, string> = {
          'Content-Type': 'application/json'
        };
        if (resolvedKey) {
          headers['Authorization'] = `Bearer ${resolvedKey}`;
        }
        if (resolvedBaseUrl?.includes('openrouter.ai')) {
          headers['HTTP-Referer'] = 'http://localhost:3000';
          headers['X-Title'] = 'DEDSEC AI Workspace';
        }

        const res = await fetch(endpoint, { headers, signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Provider returned HTTP ${res.status}: ${await res.text()}`);
        }

        const data = await res.json();
        const rawList = data.data || data.models || [];

        for (const item of rawList) {
          const id = item.id || item.name;
          const lowerId = id.toLowerCase();
          const isVision = lowerId.includes('vision') || lowerId.includes('vl') || lowerId.includes('4o') || lowerId.includes('gemini');
          const isCoding = lowerId.includes('coder') || lowerId.includes('code') || lowerId.includes('qwen') || lowerId.includes('4o') || lowerId.includes('sonnet');
          const isReasoning = lowerId.includes('r1') || lowerId.includes('o1') || lowerId.includes('o3') || lowerId.includes('reason');

          let contextLength = 32768;
          if (item.context_length) contextLength = item.context_length;
          else if (lowerId.includes('128k') || lowerId.includes('4o')) contextLength = 128000;
          else if (lowerId.includes('200k') || lowerId.includes('sonnet')) contextLength = 200000;
          else if (lowerId.includes('1m') || lowerId.includes('gemini')) contextLength = 1000000;

          const tags = ['cloud'];
          if (isVision) tags.push('vision');
          if (isCoding) tags.push('coding');
          if (isReasoning) tags.push('reasoning');

          detectedModels.push({
            id,
            displayName: item.name || id,
            providerId: providerId || 'prov-cloud',
            providerName,
            contextLength,
            tags,
            description: `Auto-detected via API key on ${new Date().toLocaleDateString()}`,
            isVision,
            isCoding,
            isReasoning
          });
        }
      }
    } catch (apiErr: unknown) {
      clearTimeout(timeout);
      const msg = apiErr instanceof Error ? apiErr.message : 'Failed to query provider models endpoint';
      return NextResponse.json({ error: msg }, { status: 400 });
    } finally {
      clearTimeout(timeout);
    }

    // Sort detected models (flagship/vision/coding first)
    detectedModels.sort((a, b) => {
      if (a.isVision && !b.isVision) return -1;
      if (!a.isVision && b.isVision) return 1;
      return a.id.localeCompare(b.id);
    });

    // Auto-register into db so they appear immediately in Model Selector
    if (saveToWorkspace && detectedModels.length > 0) {
      for (const dm of detectedModels) {
        const record: ModelRecord = {
          id: dm.id,
          providerId: dm.providerId,
          name: dm.id,
          displayName: dm.displayName,
          isLocal: false,
          contextLength: dm.contextLength,
          tags: dm.tags,
          description: dm.description,
          isLoaded: true
        };
        db.addOrUpdateModel(record);
      }
    }

    return NextResponse.json({
      success: true,
      providerName,
      totalDetected: detectedModels.length,
      models: detectedModels
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'API key model detection failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
