import { db } from '@/lib/storage';
import { decryptSecret } from '@/lib/crypto';
import { ModelRecord } from '@/lib/types';
import { OllamaAdapter } from './ollama';

function cleanModelDisplayName(id: string, rawName?: string): string {
  if (rawName && rawName.trim() && !rawName.startsWith('models/')) {
    return rawName.trim();
  }
  const cleanId = id.replace(/^models\//, '');
  return cleanId
    .split(/[-_:]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * Automatically fetches all models from a configured provider
 * and registers them into the workspace database.
 */
export async function syncProviderModels(
  providerId: string,
  customApiKey?: string,
  userId?: string
): Promise<{
  success: boolean;
  count: number;
  models: ModelRecord[];
  error?: string;
}> {
  const provider = db.getRawProvider(providerId);
  if (!provider) {
    return { success: false, count: 0, models: [], error: 'Provider not found' };
  }

  const apiKey = customApiKey ? customApiKey.trim() : (provider.apiKeyEnc ? decryptSecret(provider.apiKeyEnc) : undefined);
  const synced: ModelRecord[] = [];

  try {
    if (provider.id === 'prov-lightning') {
      const studioModels: ModelRecord[] = [
        {
          id: 'lightning-qwen-coder',
          name: 'qwen2.5-coder:7b',
          displayName: 'Qwen 2.5 Coder 7B (DedSec Studio)',
          providerId: provider.id,
          providerName: provider.name,
          userId: userId || undefined,
          isLocal: false,
          contextLength: 32768,
          parameters: '7B Code',
          description: 'Hosted on your Lightning AI Studio (DedSec Ai). High-performance coding and syntax analysis.',
          supportsVision: false,
          isAvailable: true,
          tags: [provider.name, 'qwen', 'code', 'studio']
        },
        {
          id: 'lightning-qwen-27b',
          name: 'qwen3.8-27b-uncensored',
          displayName: 'Qwen 3.8 27B Uncensored (DedSec Studio)',
          providerId: provider.id,
          providerName: provider.name,
          userId: userId || undefined,
          isLocal: false,
          contextLength: 32768,
          parameters: '27B Studio',
          description: 'Hosted on your Lightning AI Studio (DedSec Ai). Zero-refusal unrestricted reasoning.',
          supportsVision: false,
          isAvailable: true,
          tags: [provider.name, 'qwen', 'uncensored', 'studio']
        },
        {
          id: 'lightning-deepseek-v4',
          name: 'deepseek-v4.1-flash',
          displayName: 'DeepSeek V4.1 Flash (DedSec Studio)',
          providerId: provider.id,
          providerName: provider.name,
          userId: userId || undefined,
          isLocal: false,
          contextLength: 131072,
          parameters: 'DeepSeek Studio',
          description: 'Hosted on your Lightning AI Studio (DedSec Ai). Ultra-low latency reasoning and chat.',
          supportsVision: false,
          isAvailable: true,
          tags: [provider.name, 'deepseek', 'fast', 'studio']
        }
      ];
      synced.push(...studioModels);
    } else if (provider.type === 'ollama') {
      const ollama = new OllamaAdapter(provider.baseUrl);
      const list = await ollama.listModels();
      for (const m of list) {
        const modelRecord: ModelRecord = {
          id: provider.id === 'prov-ollama' ? m.name : `${provider.id}:${m.name}`,
          name: m.name,
          displayName: cleanModelDisplayName(m.name),
          providerId: provider.id,
          providerName: provider.name,
          isLocal: true,
          contextLength: 8192,
          parameters: m.details?.parameter_size || 'Local',
          supportsVision: Boolean(
            m.details?.family?.toLowerCase().includes('vision') ||
            m.name.toLowerCase().includes('vision') ||
            m.name.toLowerCase().includes('llava')
          ),
          isAvailable: true,
          tags: [provider.name, 'ollama', 'local', m.details?.parameter_size || '']
        };
        synced.push(modelRecord);
      }
      if (synced.length > 0) {
        db.addOrUpdateModels(synced);
      }
    } else {
      // OpenAI Compatible, Google AI Studio, Groq, OpenRouter, Mistral, etc.
      let baseUrl = provider.baseUrl.replace(/\/$/, '');
      if (baseUrl.includes('generativelanguage.googleapis.com') && !baseUrl.includes('/openai')) {
        baseUrl = `${baseUrl}/openai`;
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);

      // Attempt 1: ${baseUrl}/models
      let res = await fetch(`${baseUrl}/models`, {
        headers,
        signal: controller.signal
      }).catch(() => null);

      // Attempt 2: If failed and doesn't have /v1, try /v1/models
      if ((!res || !res.ok) && !baseUrl.endsWith('/v1')) {
        res = await fetch(`${baseUrl}/v1/models`, {
          headers,
          signal: controller.signal
        }).catch(() => null);
      }

      // Attempt 3: Google Studio native fallback
      if ((!res || !res.ok) && baseUrl.includes('generativelanguage.googleapis.com') && apiKey) {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
          signal: controller.signal
        }).catch(() => null);
      }

      clearTimeout(timeout);

      if (res && res.ok) {
        const data = await res.json().catch(() => ({}));
        const rawList: any[] = data.data || data.models || (Array.isArray(data) ? data : []);

        for (const item of rawList) {
          if (!item) continue;
          const rawId: string = item.id || item.name;
          if (!rawId) continue;

          // Skip embedding or audio-only non-chat models unless specifically marked chat
          if (
            (rawId.includes('embedding') ||
              rawId.includes('embed-') ||
              rawId.includes('aqa') ||
              rawId.includes('imagen')) &&
            !rawId.includes('gemini')
          ) {
            continue;
          }

          const cleanId = rawId.replace(/^models\//, '');
          const isGemini = cleanId.startsWith('gemini');
          const isVision = Boolean(
            item.input_types?.includes('image') ||
            item.tags?.some((t: string) => t.toLowerCase().includes('vision') || t.toLowerCase().includes('image')) ||
            item.architecture?.input_modalities?.includes('image') ||
            cleanId.includes('vision') ||
            cleanId.includes('flash') ||
            isGemini
          );

          const contextLength =
            item.input_limit ||
            item.context_length ||
            (cleanId.includes('1m') || isGemini ? 1048576 : cleanId.includes('2m') ? 2097152 : 128000);

          // Build a richer display name for Lightning AI models
          let displayName = cleanModelDisplayName(cleanId, item.name || item.displayName);
          const isLightning = provider.id === 'prov-lightning';
          if (isLightning && !displayName.toLowerCase().includes('lightning')) {
            const providerLabel = item.provider?.name ? `via ${item.provider.name}` : 'Lightning AI';
            displayName = `${displayName} (${providerLabel})`;
          }

          const modelRecord: ModelRecord = {
            id: cleanId,
            name: cleanId,
            displayName,
            providerId: provider.id,
            providerName: provider.name,
            userId: userId || undefined,
            isLocal: provider.isLocal || false,
            contextLength,
            parameters:
              (Array.isArray(item.tags) && item.tags.length > 0 ? item.tags.slice(0, 2).join(', ') : item.type) ||
              (isGemini ? 'Frontier Multimodal' : 'Cloud API'),
            description: item.description_en || item.description || `Provided by ${provider.name}`,
            supportsVision: isVision,
            isAvailable: true,
            tags: [provider.name, ...(Array.isArray(item.tags) ? item.tags : []), ...(isLightning ? ['24/7', 'cloud'] : [])]
          };

          synced.push(modelRecord);
        }
      }
    }

    if (synced.length > 0) {
      if (userId) {
        db.removeUserModels(userId, provider.id);
      }
      db.addOrUpdateModels(synced);
      db.addAuditLog('MODELS_SYNCED', {
        providerId: provider.id,
        providerName: provider.name,
        userId: userId || 'admin',
        count: synced.length
      });
    }

    return {
      success: true,
      count: synced.length,
      models: synced
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Sync failed';
    return { success: false, count: 0, models: [], error: message };
  }
}
