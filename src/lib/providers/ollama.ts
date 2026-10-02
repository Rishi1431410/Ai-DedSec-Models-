/**
 * Ollama Local Inference Adapter
 * Communicates with native Ollama daemon (default: http://127.0.0.1:11434)
 */

export interface OllamaModelTag {
  name: string;
  modified_at: string;
  size: number;
  digest: string;
  details?: {
    format: string;
    family: string;
    families: string[];
    parameter_size: string;
    quantization_level: string;
  };
}

export class OllamaAdapter {
  private baseUrl: string;

  constructor(baseUrl = 'http://127.0.0.1:11434') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  /**
   * Quick connection probe
   */
  async checkHealth(): Promise<{ online: boolean; version?: string }> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${this.baseUrl}/api/version`, {
        signal: controller.signal
      });
      clearTimeout(timeout);
      if (!res.ok) return { online: false };
      const data = await res.json();
      return { online: true, version: data.version };
    } catch {
      return { online: false };
    }
  }

  /**
   * List installed local models
   */
  async listModels(): Promise<OllamaModelTag[]> {
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.models || [];
    } catch {
      return [];
    }
  }

  /**
   * Check running loaded models and VRAM usage
   */
  async listRunning(): Promise<Array<{ name: string; size_vram: number }>> {
    try {
      const res = await fetch(`${this.baseUrl}/api/ps`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.models || [];
    } catch {
      return [];
    }
  }

  /**
   * Stream chat completion from Ollama
   */
  async *streamChat(params: {
    model: string;
    messages: Array<{ role: string; content: string }>;
    temperature?: number;
    topP?: number;
    topK?: number;
    repeatPenalty?: number;
    contextLimit?: number;
  }): AsyncGenerator<{ delta: string; done: boolean; totalTokens?: number }> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: params.model,
        messages: params.messages,
        stream: true,
        options: {
          temperature: params.temperature ?? 0.2,
          top_p: params.topP,
          top_k: params.topK,
          repeat_penalty: params.repeatPenalty,
          num_ctx: params.contextLimit ?? 8192
        }
      })
    });

    if (!res.ok || !res.body) {
      throw new Error(`Ollama error: HTTP ${res.status} - ${await res.text()}`);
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
        if (!line.trim()) continue;
        try {
          const parsed = JSON.parse(line);
          const delta = parsed.message?.content || '';
          const isDone = Boolean(parsed.done);
          const totalTokens = parsed.eval_count || 0;
          yield { delta, done: isDone, totalTokens };
        } catch {
          // ignore partial json
        }
      }
    }
  }

  /**
   * Unload model from memory by setting keep_alive to 0
   */
  async unloadModel(model: string): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          keep_alive: 0
        })
      });
      return res.ok;
    } catch {
      return false;
    }
  }
}
