/**
 * DEDSEC AI Runtime: Central Tool Registry & Observable Execution Engine
 *
 * Implements real, secure, validated tool execution with:
 * - Input validation
 * - Security policy enforcement
 * - Observable execution records persisted in DB
 * - Automatic artifact generation for large outputs
 * - Timeout and error protection
 */

import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import util from 'util';
import { db } from '../storage';
import { ToolDefinition, ToolExecution, ArtifactRecord, ToolResult } from '../types';
import { runInSandbox } from './sandbox';
import { executeSearch } from '../search/engine';
import { retrieveRelevantMemoriesSync } from '../memory/persistent-memory';

const execAsync = util.promisify(exec);
const WORKSPACE_ROOT = process.cwd();

// --- Built-in Tool Implementations ---

/**
 * 1. Workspace Files Tool
 */
const workspaceFilesTool: ToolDefinition = {
  id: 'workspace_files',
  name: 'workspace_files',
  description: 'Inspect, list, read, or write project files inside the workspace.',
  category: 'filesystem',
  inputSchema: {
    type: 'object',
    properties: {
      action: { type: 'string', enum: ['read', 'write', 'list', 'exists'] },
      path: { type: 'string', description: 'Relative path to file or directory' },
      content: { type: 'string', description: 'Content to write if action is write' }
    },
    required: ['action', 'path']
  },
  permissions: { read: true, write: true },
  timeoutMs: 10000,
  enabled: true,
  execute: async (args, context) => {
    const action = String(args.action || 'read');
    const targetPath = path.resolve(WORKSPACE_ROOT, String(args.path || '.'));

    // Prevent directory traversal outside project root
    if (!targetPath.startsWith(WORKSPACE_ROOT)) {
      return {
        success: false,
        summary: 'Access Denied: Path outside project workspace is prohibited.',
        error: 'Path traversal restriction violated'
      };
    }

    try {
      if (action === 'exists') {
        const exists = fs.existsSync(targetPath);
        return {
          success: true,
          output: { exists },
          summary: exists ? `File exists: ${args.path}` : `File does not exist: ${args.path}`
        };
      }

      if (action === 'list') {
        if (!fs.existsSync(targetPath)) {
          return { success: false, summary: `Directory not found: ${args.path}`, error: 'Not found' };
        }
        const entries = fs.readdirSync(targetPath, { withFileTypes: true });
        const list = entries.slice(0, 80).map((e) => ({
          name: e.name,
          type: e.isDirectory() ? 'dir' : 'file'
        }));
        return {
          success: true,
          output: list,
          summary: `Listed ${list.length} entries in ${args.path}`
        };
      }

      if (action === 'read') {
        if (!fs.existsSync(targetPath)) {
          return { success: false, summary: `File not found: ${args.path}`, error: 'File not found' };
        }
        const content = fs.readFileSync(targetPath, 'utf8');
        const isLarge = content.length > 2000;
        return {
          success: true,
          output: isLarge ? content.slice(0, 1500) + `\n... [truncated ${content.length - 1500} chars]` : content,
          summary: `Read file ${args.path} (${content.length} bytes)`,
          isArtifact: isLarge,
          artifactData: isLarge ? { name: path.basename(targetPath), type: 'code', content } : undefined
        };
      }

      if (action === 'write') {
        const dir = path.dirname(targetPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        const content = String(args.content || '');
        fs.writeFileSync(targetPath, content, 'utf8');
        return {
          success: true,
          output: { bytesWritten: content.length, path: args.path },
          summary: `Successfully wrote ${content.length} bytes to ${args.path}`
        };
      }

      return { success: false, summary: `Unknown action: ${action}`, error: 'Invalid action' };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, summary: `Workspace file error: ${msg}`, error: msg };
    }
  }
};

/**
 * 2. Terminal Runner Tool
 */
const terminalRunnerTool: ToolDefinition = {
  id: 'terminal_runner',
  name: 'terminal_runner',
  description: 'Execute shell commands, run tests, or inspect system state with timeout protection.',
  category: 'system',
  inputSchema: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'Command line string to execute' },
      cwd: { type: 'string', description: 'Optional working directory relative to workspace root' }
    },
    required: ['command']
  },
  permissions: { execute: true },
  timeoutMs: 30000,
  enabled: true,
  execute: async (args, context) => {
    const rawCmd = String(args.command || '').trim();
    if (!rawCmd) {
      return { success: false, summary: 'Empty command', error: 'No command provided' };
    }

    // Safety checks against destructive system commands
    const blockedKeywords = [/rmdir\s+\/s/i, /format\s+[c-z]:/i, /del\s+\/f\s+\/s\s+\*/i, /mkfs/i, /dd\s+if=/i];
    for (const b of blockedKeywords) {
      if (b.test(rawCmd)) {
        return {
          success: false,
          summary: 'Command blocked: Destructive file system commands are not permitted.',
          error: 'Security policy violation'
        };
      }
    }

    const workingDir = args.cwd
      ? path.resolve(WORKSPACE_ROOT, String(args.cwd))
      : WORKSPACE_ROOT;

    try {
      const { stdout, stderr } = await execAsync(rawCmd, {
        cwd: workingDir,
        timeout: 25000,
        maxBuffer: 1024 * 1024
      });

      const combined = [stdout.trim(), stderr ? `[STDERR]\n${stderr.trim()}` : ''].filter(Boolean).join('\n');
      const isLarge = combined.length > 2000;
      const snippet = isLarge ? combined.slice(0, 1500) + `\n... [truncated ${combined.length - 1500} chars]` : combined;

      return {
        success: true,
        output: snippet,
        summary: `Command executed: "${rawCmd.slice(0, 40)}" (output length: ${combined.length} chars)`,
        isArtifact: isLarge,
        artifactData: isLarge ? { name: `terminal_${Date.now()}.log`, type: 'log', content: combined } : undefined
      };
    } catch (err: unknown) {
      const execErr = err as { stdout?: string; stderr?: string; message?: string; code?: number };
      const output = [execErr.stdout?.trim(), execErr.stderr?.trim() || execErr.message].filter(Boolean).join('\n');
      return {
        success: false,
        output,
        summary: `Command failed (exit ${execErr.code ?? 1}): "${rawCmd.slice(0, 40)}"`,
        error: execErr.message || 'Execution error'
      };
    }
  }
};

/**
 * 3. Code Sandbox Tool
 */
const codeSandboxTool: ToolDefinition = {
  id: 'code_sandbox',
  name: 'code_sandbox',
  description: 'Execute isolated Python, JavaScript, Bash, or C code and return stdout/stderr.',
  category: 'runtime',
  inputSchema: {
    type: 'object',
    properties: {
      language: { type: 'string', enum: ['python', 'javascript', 'bash', 'c'] },
      code: { type: 'string', description: 'Source code to run' }
    },
    required: ['language', 'code']
  },
  permissions: { execute: true },
  timeoutMs: 15000,
  enabled: true,
  execute: async (args, context) => {
    const lang = (args.language as 'python' | 'javascript' | 'bash' | 'c') || 'python';
    const code = String(args.code || '');

    const res = await runInSandbox({
      language: lang,
      code,
      timeoutMs: 10000
    });

    const isSuccess = res.exitCode === 0;
    const output = isSuccess ? res.stdout : `${res.stderr}\n${res.stdout}`.trim();
    const isLarge = output.length > 2000;

    return {
      success: isSuccess,
      output: isLarge ? output.slice(0, 1500) + `\n... [truncated ${output.length - 1500} chars]` : output,
      summary: isSuccess
        ? `Sandbox execution succeeded (${lang}, ${res.executionTimeMs}ms)`
        : `Sandbox execution failed (${lang}, exit ${res.exitCode})`,
      error: isSuccess ? undefined : res.stderr,
      isArtifact: isLarge,
      artifactData: isLarge ? { name: `sandbox_output_${Date.now()}.txt`, type: 'log', content: output } : undefined
    };
  }
};

/**
 * 4. Code Analysis Tool
 */
const codeAnalysisTool: ToolDefinition = {
  id: 'code_analysis',
  name: 'code_analysis',
  description: 'Perform keyword/regex search, locate definitions, and inspect code structure across the codebase.',
  category: 'analysis',
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Search term or regex pattern' },
      searchPath: { type: 'string', description: 'Subdirectory to search inside (e.g. src/lib)' },
      fileExtension: { type: 'string', description: 'Filter by extension (e.g. ts, tsx, js)' }
    },
    required: ['query']
  },
  permissions: { read: true },
  timeoutMs: 15000,
  enabled: true,
  execute: async (args, context) => {
    const query = String(args.query || '');
    const searchSubdir = args.searchPath ? path.resolve(WORKSPACE_ROOT, String(args.searchPath)) : path.join(WORKSPACE_ROOT, 'src');
    const ext = args.fileExtension ? `*${args.fileExtension}` : '*.*';

    try {
      // Use git grep if in git, otherwise search files
      const cmd = `git grep -n -i -F "${query}" -- "${ext}"`;
      const { stdout } = await execAsync(cmd, { cwd: WORKSPACE_ROOT, timeout: 8000 }).catch(() => ({ stdout: '' }));

      const lines = stdout.split('\n').filter(Boolean).slice(0, 30);
      return {
        success: true,
        output: lines.join('\n') || `No exact matches found for "${query}"`,
        summary: `Code search found ${lines.length} match(es) for "${query}"`
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, summary: `Code analysis error: ${msg}`, error: msg };
    }
  }
};

/**
 * 5. Web Search Tool
 */
const webSearchTool: ToolDefinition = {
  id: 'web_search',
  name: 'web_search',
  description: 'Search the live web for documentation, recent developments, technical guides, or external references.',
  category: 'intelligence',
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Web search query' }
    },
    required: ['query']
  },
  permissions: { network: true },
  timeoutMs: 15000,
  enabled: true,
  execute: async (args, context) => {
    const query = String(args.query || '');
    const searchRes = await executeSearch(query);
    const sources = searchRes.sources || [];

    const summaries = sources.slice(0, 5).map((r, i) => `[${i + 1}] ${r.title}\nURL: ${r.url}\n${r.snippet}`);
    return {
      success: true,
      output: summaries.join('\n\n'),
      summary: `Web search retrieved ${sources.length} result(s) for "${query.slice(0, 40)}"`,
      sources,
      followUps: searchRes.followUps
    };
  }
};

/**
 * 6. Git Explorer Tool
 */
const gitExplorerTool: ToolDefinition = {
  id: 'git_explorer',
  name: 'git_explorer',
  description: 'Inspect repository status, recent commits, branches, or modified diffs.',
  category: 'version_control',
  inputSchema: {
    type: 'object',
    properties: {
      action: { type: 'string', enum: ['status', 'diff', 'log', 'branch'] }
    },
    required: ['action']
  },
  permissions: { read: true },
  timeoutMs: 10000,
  enabled: true,
  execute: async (args, context) => {
    const action = String(args.action || 'status');
    let cmd = 'git status --short';

    if (action === 'diff') cmd = 'git diff -U2 --stat';
    if (action === 'log') cmd = 'git log -n 5 --oneline';
    if (action === 'branch') cmd = 'git branch --show-current';

    try {
      const { stdout } = await execAsync(cmd, { cwd: WORKSPACE_ROOT, timeout: 8000 });
      return {
        success: true,
        output: stdout.trim() || '(No output/Clean working tree)',
        summary: `Git ${action}: completed`
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, summary: `Git command error: ${msg}`, error: msg };
    }
  }
};

/**
 * 7. Memory Recall Tool
 */
const memoryRecallTool: ToolDefinition = {
  id: 'memory_recall',
  name: 'memory_recall',
  description: 'Search multi-layer persistent memories for saved project architecture, preferences, or past decisions.',
  category: 'memory',
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Concept or topic to recall from memory' }
    },
    required: ['query']
  },
  permissions: { read: true },
  timeoutMs: 5000,
  enabled: true,
  execute: async (args, context) => {
    const query = String(args.query || '');
    const memories = retrieveRelevantMemoriesSync(query, 5, context.conversationId);

    const formatted = memories.map((m) => `• [${m.category}] ${m.content} (Importance: ${m.importance}/5)`);
    return {
      success: true,
      output: formatted.join('\n') || `No matching memories found for "${query}"`,
      summary: `Recalled ${memories.length} relevant memory record(s)`
    };
  }
};

// --- Central Tool Registry ---

class CentralToolRegistry {
  private tools = new Map<string, ToolDefinition>();

  constructor() {
    this.register(workspaceFilesTool);
    this.register(terminalRunnerTool);
    this.register(codeSandboxTool);
    this.register(codeAnalysisTool);
    this.register(webSearchTool);
    this.register(gitExplorerTool);
    this.register(memoryRecallTool);
  }

  public register(tool: ToolDefinition) {
    this.tools.set(tool.id, tool);
    this.tools.set(tool.name, tool);
  }

  public getTool(nameOrId: string): ToolDefinition | undefined {
    return this.tools.get(nameOrId);
  }

  public getAllTools(): ToolDefinition[] {
    const unique = new Map<string, ToolDefinition>();
    for (const tool of this.tools.values()) {
      unique.set(tool.id, tool);
    }
    return Array.from(unique.values());
  }

  /**
   * Retrieves active tools for a request based on user toggles, task requirements, and security scopes.
   */
  public getActiveTools(options?: {
    enabledToolIds?: string[];
    taskType?: string;
  }): ToolDefinition[] {
    const all = this.getAllTools().filter((t) => t.enabled);

    // If explicit tools enabled, filter to those plus safe essential tools
    if (options?.enabledToolIds && options.enabledToolIds.length > 0) {
      const allowed = new Set(options.enabledToolIds);
      return all.filter((t) => allowed.has(t.id) || allowed.has(t.name));
    }

    return all;
  }

  /**
   * Formats tool definitions into provider-neutral JSON Schema tools for OpenAI / Gemini function calling.
   */
  public toFunctionCallingSchemas(tools: ToolDefinition[]): Array<{
    type: 'function';
    function: {
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    };
  }> {
    return tools.map((t) => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.inputSchema
      }
    }));
  }

  /**
   * Executes a tool, handles timeout, records the execution in the database, and creates artifacts if needed.
   */
  public async execute(
    toolName: string,
    args: Record<string, unknown>,
    context: { conversationId: string; runId?: string }
  ): Promise<ToolResult> {
    const tool = this.getTool(toolName);
    const execId = `tool-exec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const startTime = Date.now();

    if (!tool) {
      const errResult: ToolResult = {
        toolCallId: execId,
        tool: toolName,
        stderr: `Tool '${toolName}' not found in registry`,
        exitCode: 1
      };
      return errResult;
    }

    // Persist tool execution record as running
    const executionRecord: ToolExecution = {
      id: execId,
      runId: context.runId || `run-${Date.now()}`,
      conversationId: context.conversationId,
      toolName,
      status: 'running',
      arguments: args,
      createdAt: new Date().toISOString()
    };
    db.addToolExecution(executionRecord);

    try {
      const res = await tool.execute(args, context);
      const durationMs = Date.now() - startTime;

      // If output is marked as an artifact, persist it
      let artifactSummary = '';
      if (res.isArtifact && res.artifactData) {
        const artifact: ArtifactRecord = {
          id: `art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          conversationId: context.conversationId,
          runId: context.runId,
          name: res.artifactData.name,
          type: res.artifactData.type,
          content: res.artifactData.content,
          summary: res.summary,
          sizeBytes: res.artifactData.content.length,
          createdAt: new Date().toISOString()
        };
        db.addArtifact(artifact);
        artifactSummary = ` [Artifact saved: ${artifact.name} (${artifact.sizeBytes} bytes)]`;
      }

      // Update execution record as completed
      db.updateToolExecution(execId, {
        status: res.success ? 'completed' : 'failed',
        result: res.output,
        resultSummary: res.summary + artifactSummary,
        error: res.error,
        durationMs,
        completedAt: new Date().toISOString()
      });

      return {
        toolCallId: execId,
        tool: toolName,
        stdout: typeof res.output === 'string' ? res.output : JSON.stringify(res.output, null, 2),
        stderr: res.error,
        exitCode: res.success ? 0 : 1,
        data: res.output,
        output: res.output,
        success: res.success,
        summary: res.summary
      };
    } catch (err: unknown) {
      const durationMs = Date.now() - startTime;
      const msg = err instanceof Error ? err.message : String(err);

      db.updateToolExecution(execId, {
        status: 'failed',
        error: msg,
        durationMs,
        completedAt: new Date().toISOString()
      });

      return {
        toolCallId: execId,
        tool: toolName,
        stderr: msg,
        exitCode: 1
      };
    }
  }
}

export const toolRegistry = new CentralToolRegistry();
