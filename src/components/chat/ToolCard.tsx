'use client';

import React, { useState } from 'react';
import { ToolCall, ToolResult } from '@/lib/types';
import { Wrench, ChevronDown, ChevronRight, CheckCircle2, AlertCircle } from 'lucide-react';

interface ToolCardProps {
  toolCall: ToolCall;
  toolResult?: ToolResult;
}

export const ToolCard: React.FC<ToolCardProps> = ({ toolCall, toolResult }) => {
  const [expanded, setExpanded] = useState(false);

  const isComplete = Boolean(toolResult);
  const isSuccess = isComplete && (toolResult?.exitCode === 0 || !toolResult?.stderr);

  return (
    <div className="my-1.5 rounded-xl border border-neutral-200/70 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 backdrop-blur-xs overflow-hidden text-xs font-mono transition-all">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3 py-1.5 hover:bg-neutral-100/80 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Wrench className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span className="font-semibold text-neutral-700 dark:text-neutral-300 truncate">
            Tool: <span className="text-cyan-700 dark:text-cyan-300 font-bold">{toolCall.tool}</span>
          </span>
          {isComplete ? (
            isSuccess ? (
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-emerald-500/10">
                <CheckCircle2 className="w-3 h-3" /> Done
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-amber-500/10">
                <AlertCircle className="w-3 h-3" /> Warning
              </span>
            )
          ) : (
            <span className="text-cyan-600 dark:text-cyan-400/80 animate-pulse text-[10px] font-semibold">Running...</span>
          )}
        </div>
        <div className="text-neutral-400 dark:text-neutral-500 shrink-0 ml-2">
          {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </div>
      </button>

      {expanded && (
        <div className="p-3 border-t border-neutral-200/60 dark:border-neutral-800 space-y-2 bg-white/50 dark:bg-black/30">
          {/* Tool Arguments */}
          <div>
            <div className="text-neutral-400 text-[10px] uppercase tracking-wider mb-1 font-semibold">Arguments</div>
            <pre className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-950/80 text-neutral-800 dark:text-neutral-200 text-[11px] overflow-x-auto border border-neutral-200/50 dark:border-neutral-800/60">
              {JSON.stringify(toolCall.args, null, 2)}
            </pre>
          </div>

          {/* Tool Result */}
          {toolResult && (
            <div>
              <div className="text-neutral-400 text-[10px] uppercase tracking-wider mb-1 font-semibold">Execution Output</div>
              <pre className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-950/80 text-emerald-700 dark:text-emerald-400 text-[11px] overflow-x-auto whitespace-pre-wrap border border-neutral-200/50 dark:border-neutral-800/60">
                {toolResult.stdout || toolResult.stderr || JSON.stringify(toolResult.data, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
