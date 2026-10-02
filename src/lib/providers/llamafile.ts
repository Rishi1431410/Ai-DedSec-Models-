import fs from 'fs';
import path from 'path';
import { spawn, ChildProcess } from 'child_process';

export interface LlamafileStreamChunk {
  delta: string;
  reasoning?: string;
  done: boolean;
}

export class LlamafileAdapter {
  private static instance: ChildProcess | null = null;
  private static activeModelPath: string | null = null;
  private static baseUrl = 'http://127.0.0.1:8080';

  /**
   * Check if llamafile binary exists in workspace
   */
  static getBinaryPath(): string | null {
    const defaultPath = path.join(process.cwd(), 'llamafile-0.10.5.exe');
    if (fs.existsSync(defaultPath)) return defaultPath;
    const fallbackPath = path.join(process.cwd(), 'llamafile.exe');
    if (fs.existsSync(fallbackPath)) return fallbackPath;
    return null;
  }

  /**
   * Check if llamafile or llama.cpp server is actively running on port 8080
   */
  static async checkHealth(): Promise<{ online: boolean; model?: string }> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1200);
      const res = await fetch(`${this.baseUrl}/health`, {
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (res.ok) {
        return { online: true, model: this.activeModelPath || 'llamafile-server' };
      }
      return { online: false };
    } catch {
      // Also try /v1/models probe
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 1000);
        const mRes = await fetch(`${this.baseUrl}/v1/models`, {
          signal: controller.signal
        });
        clearTimeout(timeout);
        if (mRes.ok) {
          const data = await mRes.json();
          const firstModel = data.data?.[0]?.id || data.models?.[0]?.name || 'local-gguf';
          return { online: true, model: firstModel };
        }
      } catch {
        // ignore
      }
      return { online: false };
    }
  }

  /**
   * Start llamafile with a specific GGUF model
   */
  static async startServer(modelFilePath: string, port = 8080): Promise<{ success: boolean; message: string }> {
    const binPath = this.getBinaryPath();
    if (!binPath) {
      return { success: false, message: 'llamafile-0.10.5.exe not found in workspace' };
    }

    if (!fs.existsSync(modelFilePath)) {
      return { success: false, message: `Model file not found: ${modelFilePath}` };
    }

    // If already running this exact model, return immediately
    const health = await this.checkHealth();
    if (health.online && health.model && health.model.includes(path.basename(modelFilePath))) {
      return { success: true, message: `Server already active with ${path.basename(modelFilePath)}` };
    }

    // Terminate existing instance if any
    await this.stopServer();

    // Auto-detect matching mmproj multimodal vision projector
    const storeDir = path.dirname(modelFilePath);
    const modelBaseName = path.basename(modelFilePath).toLowerCase();
    let mmprojPath: string | null = null;

    if (fs.existsSync(storeDir)) {
      const files = fs.readdirSync(storeDir);
      const mmprojCandidates = files.filter(
        (f) => f.toLowerCase().startsWith('mmproj-') && f.toLowerCase().endsWith('.gguf')
      );
      if (mmprojCandidates.length > 0) {
        const match =
          mmprojCandidates.find((f) => {
            const clean = f.toLowerCase().replace(/^mmproj[-_]/i, '');
            return (
              (modelBaseName.includes('gemma') && clean.includes('gemma')) ||
              modelBaseName.includes(clean) ||
              clean.includes(modelBaseName.slice(0, 8))
            );
          }) || mmprojCandidates[0];
        mmprojPath = path.join(storeDir, match);
      }
    }

    try {
      const args = [
        '-m',
        modelFilePath,
        '-c',
        '8192',
        '--threads',
        '8',
        '--server',
        '--port',
        port.toString(),
        '--host',
        '127.0.0.1',
        '--gpu',
        'disable' // Use CPU for rock-solid stability with mmproj multimodal projectors on Windows
      ];

      if (mmprojPath && fs.existsSync(mmprojPath)) {
        args.push('--mmproj', mmprojPath);
      }

      this.instance = spawn(binPath, args, {
        cwd: process.cwd(),
        detached: false,
        stdio: 'ignore'
      });

      this.activeModelPath = path.basename(modelFilePath);

      // Wait up to 10 seconds for server to reach ready state
      for (let i = 0; i < 15; i++) {
        await new Promise((r) => setTimeout(r, 700));
        const currentHealth = await this.checkHealth();
        if (currentHealth.online) {
          return { success: true, message: `Llamafile server active with ${this.activeModelPath}` };
        }
      }

      return {
        success: true,
        message: `Llamafile process spawned with PID ${this.instance.pid}. Initializing weights...`
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown spawn error';
      return { success: false, message };
    }
  }

  /**
   * Stop active llamafile server process
   */
  static async stopServer(): Promise<boolean> {
    if (this.instance) {
      try {
        this.instance.kill();
      } catch {
        // ignore
      }
      this.instance = null;
      this.activeModelPath = null;
      return true;
    }
    return false;
  }

  /**
   * Stream chat completions using standard OpenAI-compatible API from llamafile
   */
  static async *streamChat(params: {
    messages: Array<{ role: string; content: string | any[]; images?: string[] }>;
    temperature?: number;
    topP?: number;
    topK?: number;
    repeatPenalty?: number;
    maxTokens?: number;
  }): AsyncGenerator<LlamafileStreamChunk> {
    // Format messages for multimodal vision support if images are attached
    const formattedMessages = params.messages.map((m) => {
      if (m.images && m.images.length > 0) {
        const parts: any[] = [
          { type: 'text', text: typeof m.content === 'string' ? m.content : '' }
        ];
        for (const img of m.images) {
          parts.push({
            type: 'image_url',
            image_url: { url: img }
          });
        }
        return { role: m.role, content: parts };
      }
      return { role: m.role, content: m.content };
    });

    const res = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages: formattedMessages,
        temperature: params.temperature ?? 0.7,
        top_p: params.topP,
        top_k: params.topK,
        repeat_penalty: params.repeatPenalty,
        max_tokens: params.maxTokens ?? 4096,
        stream: true
      })
    });

    if (!res.ok || !res.body) {
      throw new Error(`Llamafile server error: ${res.status} ${res.statusText}`);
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
        const jsonStr = trimmed.replace(/^data:\s*/, '');
        if (jsonStr === '[DONE]') {
          yield { delta: '', done: true };
          return;
        }

        try {
          const parsed = JSON.parse(jsonStr);
          const deltaContent = parsed.choices?.[0]?.delta?.content || '';
          const deltaReasoning = parsed.choices?.[0]?.delta?.reasoning_content || '';

          if (deltaReasoning) {
            yield { delta: '', reasoning: deltaReasoning, done: false };
          }
          if (deltaContent) {
            yield { delta: deltaContent, done: false };
          }
        } catch {
          // ignore partial
        }
      }
    }
  }
}
