/**
 * OpenAI-Compatible & Cloud Inference Adapter
 * Supports OpenAI, Groq, OpenRouter, llama.cpp server, LiteLLM gateway, vLLM
 */

export class OpenAICompatibleAdapter {
  private baseUrl: string;
  private apiKey?: string;

  constructor(baseUrl?: string, apiKey?: string) {
    const raw = baseUrl || 'https://api.openai.com/v1';
    let clean = raw.replace(/\/$/, '');
    // Auto-normalize Google Generative Language API to its OpenAI endpoint
    if (clean.includes('generativelanguage.googleapis.com') && !clean.includes('/openai')) {
      clean = `${clean}/openai`;
    }
    this.baseUrl = clean;
    this.apiKey = apiKey;
  }

  async checkHealth(): Promise<{ online: boolean; modelsCount?: number; error?: string }> {
    try {
      const headers: Record<string, string> = {};
      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);

      // 1. If Google Studio / Gemini endpoint, test OpenAI models endpoint or direct v1beta endpoint
      if (this.baseUrl.includes('generativelanguage.googleapis.com')) {
        let gRes = await fetch(`${this.baseUrl}/models`, {
          headers,
          signal: controller.signal
        }).catch(() => null);

        if (!gRes || !gRes.ok) {
          // Direct fallback
          const directUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${this.apiKey}`;
          gRes = await fetch(directUrl, { signal: controller.signal }).catch(() => null);
        }

        clearTimeout(timeout);
        if (gRes && gRes.ok) {
          const data = await gRes.json().catch(() => ({}));
          const count = data.models?.length || data.data?.length || 50;
          return { online: true, modelsCount: count };
        }
      }

      // 2. Try /models first
      let res = await fetch(`${this.baseUrl}/models`, {
        headers,
        signal: controller.signal
      }).catch(() => null);

      // If /models failed, try /v1/models
      if (!res || !res.ok) {
        res = await fetch(`${this.baseUrl}/v1/models`, {
          headers,
          signal: controller.signal
        }).catch(() => null);
      }

      // If still not ok, try /health
      if (!res || !res.ok) {
        res = await fetch(`${this.baseUrl}/health`, {
          headers,
          signal: controller.signal
        }).catch(() => null);
      }

      clearTimeout(timeout);
      if (!res || !res.ok) {
        return { online: false, error: res ? `Status ${res.status}` : 'Connection timed out' };
      }
      const data = await res.json().catch(() => ({}));
      return { online: true, modelsCount: data.data?.length || 1 };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Connection failed';
      return { online: false, error: msg };
    }
  }

  async *streamChat(params: {
    model: string;
    messages: Array<{ role: string; content: string; images?: string[] }>;
    temperature?: number;
    topP?: number;
    maxTokens?: number;
  }): AsyncGenerator<{ delta: string; reasoning?: string; done: boolean; finishReason?: string }> {
    // If Google Generative Language (Gemini), use native streamGenerateContent endpoint for 100% multimodal fidelity
    if (this.baseUrl.includes('generativelanguage.googleapis.com')) {
      const contents: Array<{ role: string; parts: any[] }> = [];
      let systemInstruction: any = undefined;

      const systemParts = params.messages
        .filter((m) => m.role === 'system')
        .map((m) => m.content)
        .filter(Boolean);

      if (systemParts.length > 0) {
        systemInstruction = {
          parts: [{ text: systemParts.join('\n\n') }]
        };
      }

      for (const m of params.messages) {
        if (m.role === 'system') continue;
        const role = m.role === 'assistant' ? 'model' : 'user';
        const parts: any[] = [];

        if (m.images && m.images.length > 0) {
          for (const img of m.images) {
            const match = img.match(/^data:([^;]+);base64,(.+)$/);
            if (match) {
              parts.push({
                inline_data: {
                  mime_type: match[1],
                  data: match[2]
                }
              });
            }
          }
        }

        if (m.content) {
          parts.push({ text: m.content });
        } else if (parts.length > 0 && !m.content) {
          parts.push({ text: 'Analyze this image.' });
        }

        if (parts.length > 0) {
          const lastTurn = contents[contents.length - 1];
          if (lastTurn && lastTurn.role === role) {
            lastTurn.parts.push(...parts);
          } else {
            contents.push({ role, parts });
          }
        }
      }

      if (contents.length > 0 && contents[0].role === 'model') {
        contents.unshift({ role: 'user', parts: [{ text: 'Hello' }] });
      }

      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(params.model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(this.apiKey || '')}`;

      const geminiBody: any = { contents };
      if (systemInstruction) {
        geminiBody.system_instruction = systemInstruction;
      }
      if (params.temperature !== undefined) {
        geminiBody.generationConfig = {
          temperature: params.temperature,
          topP: params.topP,
          maxOutputTokens: params.maxTokens ?? 4096
        };
      }

      const res = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(geminiBody)
      });

      if (!res.ok || !res.body) {
        throw new Error(`Gemini API error: HTTP ${res.status} - ${await res.text()}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.replace(/^data:\s*/, '');
          if (dataStr === '[DONE]') {
            yield { delta: '', done: true, finishReason: 'stop' };
            return;
          }

          try {
            const parsed = JSON.parse(dataStr);
            const candidate = parsed.candidates?.[0];
            const finishReason = candidate?.finishReason;
            let delta = '';
            let reasoning = '';

            for (const part of candidate?.content?.parts || []) {
              if (part.thought) {
                reasoning += part.text || '';
              } else {
                delta += part.text || '';
              }
            }

            if (delta || reasoning || finishReason) {
              yield {
                delta,
                reasoning: reasoning || undefined,
                done: Boolean(finishReason),
                finishReason: finishReason?.toLowerCase()
              };
            }
          } catch {
            // ignore partial json
          }
        }
      }
      return;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    // Combine all system instructions into one top-level system message for strict compatibility
    const systemParts: string[] = [];
    const conversationMessages: any[] = [];

    for (const m of params.messages) {
      if (m.role === 'system') {
        systemParts.push(m.content);
      } else if (m.images && m.images.length > 0 && m.role === 'user') {
        const contentParts: Array<{ type: string; text?: string; image_url?: { url: string } }> = [
          { type: 'text', text: m.content || 'Analyze this image.' }
        ];
        for (const img of m.images) {
          contentParts.push({
            type: 'image_url',
            image_url: { url: img }
          });
        }
        conversationMessages.push({ role: m.role, content: contentParts });
      } else {
        conversationMessages.push({ role: m.role, content: m.content });
      }
    }

    const formattedMessages = systemParts.length > 0
      ? [{ role: 'system', content: systemParts.join('\n\n') }, ...conversationMessages]
      : conversationMessages;

    const isOpenerRouter = this.baseUrl.includes('openrouter.ai');
    const effectiveMaxTokens = isOpenerRouter
      ? Math.min(params.maxTokens ?? 2048, 2048)
      : (params.maxTokens ?? 4096);

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: params.model,
        messages: formattedMessages,
        stream: true,
        temperature: params.temperature ?? 0.2,
        top_p: params.topP,
        max_tokens: effectiveMaxTokens
      })
    });

    if (!res.ok || !res.body) {
      throw new Error(`OpenAI-compatible error: HTTP ${res.status} - ${await res.text()}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const dataStr = trimmed.replace(/^data:\s*/, '');
        if (dataStr === '[DONE]') {
          yield { delta: '', done: true, finishReason: 'stop' };
          return;
        }

        try {
          const parsed = JSON.parse(dataStr);
          const deltaObj = parsed.choices?.[0]?.delta;
          const delta = deltaObj?.content || '';
          const reasoning = deltaObj?.reasoning_content || deltaObj?.reasoning || deltaObj?.thought || '';
          const finishReason = parsed.choices?.[0]?.finish_reason;
          if (delta || reasoning || finishReason) {
            yield { delta, reasoning: reasoning || undefined, done: Boolean(finishReason), finishReason };
          }
        } catch {
          // ignore partial json
        }
      }
    }
  }
}
