import { exec } from 'child_process';
import util from 'util';
import fs from 'fs';
import path from 'path';
import os from 'os';
import vm from 'vm';

const execAsync = util.promisify(exec);

export interface SandboxExecutionRequest {
  language: 'python' | 'javascript' | 'bash' | 'c';
  code: string;
  timeoutMs?: number;
}

export interface SandboxExecutionResponse {
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTimeMs: number;
}

/**
 * Fallback lightweight Python evaluator when host system does not have Python installed.
 * Supports basic functions, loops, math, data structures, and print outputs.
 */
function fallbackPythonEval(code: string): { stdout: string; stderr: string; exitCode: number } {
  const outputs: string[] = [];
  const sandbox: Record<string, any> = {
    print: (...args: any[]) => {
      outputs.push(args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
    },
    range: (start: number, stop?: number, step: number = 1) => {
      if (stop === undefined) {
        stop = start;
        start = 0;
      }
      const res: number[] = [];
      for (let i = start; (step > 0 ? i < stop : i > stop); i += step) {
        res.push(i);
      }
      return res;
    },
    len: (obj: any) => obj?.length ?? 0,
    str: (v: any) => String(v),
    int: (v: any) => parseInt(v, 10),
    float: (v: any) => parseFloat(v),
    True: true,
    False: false,
    None: null
  };

  try {
    let jsCode = code;
    // Replace tuples: a, b = b, a + b -> [a, b] = [b, a + b];
    jsCode = jsCode.replace(/([a-zA-Z0-9_]+),\s*([a-zA-Z0-9_]+)\s*=\s*(.+?),\s*(.+)/g, '[$1, $2] = [$3, $4];');

    const lines = jsCode.split('\n');
    const transformed: string[] = [];
    const indentStack: number[] = [0];

    for (const rawLine of lines) {
      if (!rawLine.trim()) continue;
      const indent = rawLine.search(/\S|$/);
      const line = rawLine.trim();

      while (indentStack[indentStack.length - 1] > indent) {
        indentStack.pop();
        transformed.push('}');
      }

      if (line.startsWith('def ')) {
        const match = line.match(/^def\s+([a-zA-Z0-9_]+)\((.*?)\):/);
        if (match) {
          transformed.push(`function ${match[1]}(${match[2]}) {`);
          indentStack.push(indent + 4);
          continue;
        }
      } else if (line.startsWith('for ') && line.includes(' in range(')) {
        const match = line.match(/^for\s+([a-zA-Z0-9_]+)\s+in\s+range\((.*?)\):/);
        if (match) {
          const varName = match[1] === '_' ? '_i' : match[1];
          transformed.push(`for (let ${varName} of range(${match[2]})) {`);
          indentStack.push(indent + 4);
          continue;
        }
      } else if (line.startsWith('if ') && line.endsWith(':')) {
        const cond = line.slice(3, -1);
        transformed.push(`if (${cond}) {`);
        indentStack.push(indent + 4);
        continue;
      } else if (line.startsWith('elif ') && line.endsWith(':')) {
        const cond = line.slice(5, -1);
        transformed.push(`} else if (${cond}) {`);
        continue;
      } else if (line === 'else:') {
        transformed.push('} else {');
        continue;
      } else if (line.startsWith('return ')) {
        transformed.push(line + ';');
        continue;
      } else if (line.startsWith('print(')) {
        transformed.push(line + ';');
        continue;
      }

      transformed.push(line + (line.endsWith(';') ? '' : ';'));
    }

    while (indentStack.length > 1) {
      indentStack.pop();
      transformed.push('}');
    }

    vm.createContext(sandbox);
    vm.runInContext(transformed.join('\n'), sandbox, { timeout: 3000 });

    return {
      stdout: outputs.join('\n'),
      stderr: '',
      exitCode: 0
    };
  } catch (evalErr: any) {
    return {
      stdout: outputs.join('\n'),
      stderr: evalErr.message || 'Fallback execution error',
      exitCode: outputs.length > 0 ? 0 : 1
    };
  }
}

export async function runInSandbox(request: SandboxExecutionRequest): Promise<SandboxExecutionResponse> {
  const timeout = request.timeoutMs || 5000;
  const startTime = Date.now();
  const tmpDir = path.join(os.tmpdir(), 'dedsec_sandbox');

  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true });
  }

  const fileId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  let filePath = '';
  let command = '';

  switch (request.language) {
    case 'python':
      filePath = path.join(tmpDir, `script_${fileId}.py`);
      fs.writeFileSync(filePath, request.code, 'utf8');
      command = `python "${filePath}"`;
      break;

    case 'javascript':
      filePath = path.join(tmpDir, `script_${fileId}.js`);
      fs.writeFileSync(filePath, request.code, 'utf8');
      command = `node "${filePath}"`;
      break;

    case 'bash':
      filePath = path.join(tmpDir, `script_${fileId}.bat`);
      fs.writeFileSync(filePath, `@echo off\n${request.code}`, 'utf8');
      command = `cmd.exe /c "${filePath}"`;
      break;

    case 'c':
      filePath = path.join(tmpDir, `prog_${fileId}.c`);
      const outExe = path.join(tmpDir, `prog_${fileId}.exe`);
      fs.writeFileSync(filePath, request.code, 'utf8');
      command = `gcc "${filePath}" -o "${outExe}" && "${outExe}"`;
      break;

    default:
      return {
        stdout: '',
        stderr: 'Unsupported language',
        exitCode: 1,
        executionTimeMs: 0
      };
  }

  try {
    const { stdout, stderr } = await execAsync(command, {
      timeout,
      maxBuffer: 1024 * 1024
    });

    const executionTimeMs = Date.now() - startTime;
    return {
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      exitCode: 0,
      executionTimeMs
    };
  } catch (err: unknown) {
    const execErr = err as { stdout?: string; stderr?: string; code?: number; message?: string };
    
    // Check if python was missing on host machine
    if (request.language === 'python') {
      const isMissingPython = (execErr.stderr || execErr.message || '').includes('Python was not found') ||
                              (execErr.stderr || execErr.message || '').includes('not recognized');
      if (isMissingPython) {
        const fallback = fallbackPythonEval(request.code);
        return {
          stdout: fallback.stdout,
          stderr: fallback.stderr,
          exitCode: fallback.exitCode,
          executionTimeMs: Date.now() - startTime
        };
      }
    }

    const executionTimeMs = Date.now() - startTime;
    return {
      stdout: execErr.stdout?.trim() || '',
      stderr: execErr.stderr?.trim() || execErr.message || 'Execution error',
      exitCode: execErr.code ?? 1,
      executionTimeMs
    };
  } finally {
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch {
      // ignore cleanup error
    }
  }
}

