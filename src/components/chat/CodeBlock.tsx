'use client';

import React, { useState } from 'react';
import { Check, Copy, Play, Terminal, Loader2 } from 'lucide-react';

interface CodeBlockProps {
  language: string;
  code: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [executionResult, setExecutionResult] = useState<{
    stdout: string;
    stderr: string;
    exitCode: number;
    executionTimeMs: number;
  } | null>(null);
  const [showTerminal, setShowTerminal] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleRunInSandbox = async () => {
    setIsRunning(true);
    setShowTerminal(true);
    setExecutionResult(null);

    // Map language
    let lang = 'javascript';
    if (language.includes('py') || language.includes('python')) lang = 'python';
    else if (language.includes('sh') || language.includes('bash')) lang = 'bash';
    else if (language.includes('c') || language.includes('cpp')) lang = 'c';

    try {
      const res = await fetch('/api/tools/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: lang, code })
      });
      const data = await res.json();
      setExecutionResult(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Execution failed';
      setExecutionResult({
        stdout: '',
        stderr: message,
        exitCode: 1,
        executionTimeMs: 0
      });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="my-3.5 rounded-2xl overflow-hidden border border-neutral-300/80 dark:border-neutral-800 bg-[#f4f5f7] dark:bg-[#16181d] text-neutral-800 dark:text-neutral-200 shadow-xs transition-colors">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#eaecef] dark:bg-[#1e222b] border-b border-neutral-300/80 dark:border-neutral-800 text-xs font-mono select-none">
        <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-600 dark:bg-cyan-400 inline-block" />
          <span className="font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-300 text-[11px]">{language || 'text'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleRunInSandbox}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white dark:bg-cyan-950/70 dark:hover:bg-cyan-900/90 text-cyan-800 dark:text-cyan-300 border border-neutral-300/90 dark:border-cyan-800/60 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-2xs hover:shadow-xs"
            title="Execute safely in local sandbox"
          >
            {isRunning ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Play className="w-3 h-3 fill-cyan-600/30 text-cyan-600 dark:text-cyan-400" />
            )}
            <span>{isRunning ? 'Running...' : 'Run in Sandbox'}</span>
          </button>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white dark:bg-neutral-800/80 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-300/90 dark:border-neutral-700 transition-all cursor-pointer text-xs font-medium shadow-2xs"
            title="Copy code to clipboard"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3 text-neutral-500" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Code Body - slightly grey-white bg (#f4f5f7) with font-size increased +2 to 15px */}
      <div className="p-4 overflow-x-auto font-mono text-[15px] leading-[1.65] text-neutral-900 dark:text-neutral-100 bg-[#f4f5f7] dark:bg-[#16181d]">
        <pre className="m-0 p-0 bg-transparent">
          <code className="bg-transparent font-mono text-[15px]">{code}</code>
        </pre>
      </div>

      {/* Sandboxed Output Terminal Drawer */}
      {showTerminal && (
        <div className="border-t border-neutral-200 dark:border-neutral-800 bg-[#0f172a] text-neutral-200 p-3 text-xs font-mono">
          <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-neutral-800 text-neutral-400">
            <div className="flex items-center gap-1.5 text-cyan-400">
              <Terminal className="w-3.5 h-3.5" />
              <span className="font-bold">SANDBOX TERMINAL OUTPUT</span>
              {executionResult && (
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${executionResult.exitCode === 0 ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60' : 'bg-rose-950 text-rose-300 border border-rose-800/60'}`}>
                  Exit Code: {executionResult.exitCode} ({executionResult.executionTimeMs}ms)
                </span>
              )}
            </div>
            <button
              onClick={() => setShowTerminal(false)}
              className="text-neutral-400 hover:text-neutral-200 text-[11px] cursor-pointer"
            >
              Close
            </button>
          </div>

          {isRunning && (
            <div className="flex items-center gap-2 text-cyan-300/80 py-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Executing in isolated process...</span>
            </div>
          )}

          {executionResult && (
            <div className="space-y-1">
              {executionResult.stdout && (
                <div className="text-emerald-400/90 whitespace-pre-wrap">
                  {executionResult.stdout}
                </div>
              )}
              {executionResult.stderr && (
                <div className="text-rose-400/90 whitespace-pre-wrap">
                  {executionResult.stderr}
                </div>
              )}
              {!executionResult.stdout && !executionResult.stderr && (
                <div className="text-neutral-500 italic">[Process completed with no output]</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
