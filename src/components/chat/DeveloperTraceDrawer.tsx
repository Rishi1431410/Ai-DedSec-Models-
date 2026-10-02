'use client';

import React from 'react';
import {
  Terminal,
  X,
  Cpu,
  Sparkles,
  Wrench,
  Clock,
  Layers,
  Coins,
  ShieldAlert,
  ArrowRightLeft,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { AgentRun, TaskState, ToolExecution } from '@/lib/types';

interface DeveloperTraceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  latestRun?: AgentRun;
  taskState: TaskState | null;
  toolExecutions?: ToolExecution[];
}

export function DeveloperTraceDrawer({
  isOpen,
  onClose,
  latestRun,
  taskState,
  toolExecutions = []
}: DeveloperTraceDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-zinc-950 border-l border-zinc-800 shadow-2xl flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/60">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-cyan-400" />
              <div>
                <h2 className="text-sm font-semibold text-zinc-100 uppercase tracking-wider">
                  DEDSEC Runtime Observability Trace
                </h2>
                <div className="text-[11px] text-zinc-400">
                  Real-time execution telemetry, task checkpoints, and tool audits
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition"
              aria-label="Close trace drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-zinc-300">
            {/* Identity & Identifiers */}
            <div className="bg-zinc-900/70 p-4 rounded-xl border border-zinc-800 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Core Identifiers
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div>
                  <span className="text-zinc-500 block">Run ID:</span>
                  <span className="text-cyan-300 truncate block">{latestRun?.id || 'run-active'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Conversation ID:</span>
                  <span className="text-zinc-300 truncate block">{taskState?.conversationId || 'active-conv'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Task ID:</span>
                  <span className="text-emerald-400 truncate block">{taskState?.taskId || taskState?.id || 'task-active'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Run Status:</span>
                  <span className="text-purple-300 capitalize block">{latestRun?.status || 'Active'}</span>
                </div>
              </div>
            </div>

            {/* Model & Routing Specs */}
            <div className="bg-zinc-900/70 p-4 rounded-xl border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400" /> Model & Provider Resolution
                </span>
                {latestRun?.selectedMode && (
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-zinc-800 text-cyan-400">
                    {latestRun.selectedMode}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-zinc-500 block">Selected:</span>
                  <span className="text-zinc-200">{latestRun?.selectedModelId || 'Auto'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Resolved:</span>
                  <span className="text-emerald-400 font-medium">{latestRun?.resolvedModelId || taskState?.preferredModel || 'Standard'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Provider:</span>
                  <span className="text-zinc-200">{latestRun?.provider || taskState?.preferredProvider || 'Local/Cloud Engine'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Latency:</span>
                  <span className="text-zinc-200">{latestRun?.latencyMs ? `${latestRun.latencyMs}ms` : 'Streaming...'}</span>
                </div>
              </div>

              {latestRun?.tokenUsage && (
                <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                  <div className="flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    <span>In: {latestRun.tokenUsage.inputTokens} | Out: {latestRun.tokenUsage.outputTokens}</span>
                  </div>
                  <span className="text-emerald-400 font-semibold">
                    ${(latestRun.costEstimate || 0).toFixed(6)}
                  </span>
                </div>
              )}
            </div>

            {/* Dynamic Skills Loaded */}
            <div className="bg-zinc-900/70 p-4 rounded-xl border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Dynamic Skills Bundle
                </span>
                <span className="text-[10px] text-zinc-500">1,905 Catalog Index</span>
              </div>
              {taskState?.activeSkills && taskState.activeSkills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {taskState.activeSkills.map((s, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20 text-purple-300 font-mono text-[11px]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-zinc-500 italic">No specialized domain skills active for this turn.</div>
              )}
            </div>

            {/* Real Tool Invocations */}
            <div className="bg-zinc-900/70 p-4 rounded-xl border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-amber-400" /> Tool Executions & Audits
                </span>
                <span className="text-[10px] text-zinc-500">Sandbox Protected</span>
              </div>
              {taskState?.importantToolResults && taskState.importantToolResults.length > 0 ? (
                <div className="space-y-2">
                  {taskState.importantToolResults.map((tr, i) => (
                    <div key={i} className="bg-zinc-950 p-2.5 rounded-lg border border-zinc-850">
                      <div className="flex items-center justify-between font-mono text-[11px] text-amber-300 mb-1">
                        <span>{tr.toolName}</span>
                        <span className="text-[10px] text-zinc-600">
                          {new Date(tr.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-zinc-400 font-mono text-[11px] bg-zinc-900/60 p-1.5 rounded truncate">
                        {tr.summary}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-zinc-500 italic">No tools invoked in this turn.</div>
              )}
            </div>

            {/* Task Continuity State Snapshot */}
            {taskState && (
              <div className="bg-zinc-900/70 p-4 rounded-xl border border-zinc-800 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Task Continuity Snapshot
                </div>
                <div className="space-y-1 text-zinc-300 text-[11px]">
                  <div>
                    <span className="text-zinc-500">Objective:</span> {taskState.objective}
                  </div>
                  <div>
                    <span className="text-zinc-500">Current Goal:</span> {taskState.currentGoal}
                  </div>
                  {taskState.currentStep && (
                    <div>
                      <span className="text-zinc-500">Active Step:</span>{' '}
                      <span className="text-emerald-300">{taskState.currentStep.description}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-zinc-500">Checkpoints Completed:</span>{' '}
                    {taskState.completedWork.length}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
