'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  ChevronDown,
  ChevronUp,
  Cpu,
  Wrench,
  Sparkles,
  Layers,
  FileCode2,
  Terminal,
  ExternalLink,
  ShieldCheck,
  Activity,
  Code2,
  EyeOff,
  Eye
} from 'lucide-react';
import { TaskState, ArtifactRecord, AgentRun } from '@/lib/types';

interface AgentTaskHUDProps {
  taskState: TaskState | null;
  activeModelDisplayName?: string;
  artifacts?: ArtifactRecord[];
  latestRun?: AgentRun;
  onOpenDeveloperTrace?: () => void;
}

export function AgentTaskHUD({
  taskState,
  activeModelDisplayName = 'Auto Router',
  artifacts = [],
  latestRun,
  onOpenDeveloperTrace
}: AgentTaskHUDProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedArtifact, setSelectedArtifact] = useState<ArtifactRecord | null>(null);
  const [isHidden, setIsHidden] = useState<boolean>(false);

  // Initialize from localStorage safely on client
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsHidden(localStorage.getItem('dedsec_hud_hidden') === 'true');
    }
  }, []);

  if (
    !taskState ||
    !taskState.objective ||
    taskState.objective === 'General Conversation' ||
    /^(hi|hello|hey|greetings|hola|yo)\b[!?.]*$/i.test(taskState.objective.trim()) ||
    (taskState.plan.length === 0 && taskState.completedWork.length === 0)
  ) {
    return null;
  }

  const completedCount = taskState.completedWork.length;
  const pendingCount = taskState.pendingWork.length + (taskState.currentStep ? 1 : 0);
  const totalCount = Math.max(completedCount + pendingCount, 1);
  const progressPercent = Math.min(Math.round((completedCount / totalCount) * 100), 100);

  // If user requested to hide the HUD, render an unobtrusive micro-pill that indicates background execution
  if (isHidden) {
    return (
      <div className="w-full bg-zinc-950/40 border-b border-zinc-800/40 px-4 py-1.5 flex items-center justify-between text-xs backdrop-blur-sm transition-all duration-300">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="font-mono text-[11px] text-emerald-400 font-semibold uppercase tracking-wider shrink-0">
            Background Task:
          </span>
          <span className="text-[11px] text-zinc-300 truncate max-w-md">
            {taskState.objective}
          </span>
          {taskState.currentStep && (
            <span className="hidden sm:inline text-[10px] text-zinc-500 truncate max-w-xs">
              • {taskState.currentStep.description}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-[10px] text-zinc-400">{progressPercent}%</span>
          <button
            onClick={() => {
              setIsHidden(false);
              if (typeof window !== 'undefined') localStorage.setItem('dedsec_hud_hidden', 'false');
            }}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 border border-cyan-500/20 transition cursor-pointer"
            title="Expand Task Status HUD"
          >
            <Eye className="w-3 h-3" />
            <span>Show HUD</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-zinc-950/85 backdrop-blur-md border-b border-zinc-800/80 text-zinc-200 transition-all duration-300">
      {/* Primary Bar */}
      <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
        {/* Left: Task Info & Progress */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
            <Activity className="w-4 h-4 animate-pulse" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                Active Task
              </span>
              <span className="text-[11px] text-zinc-500">•</span>
              <span className="text-xs font-medium text-zinc-200 truncate">
                {taskState.objective}
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-zinc-400 mt-0.5">
              {taskState.currentStep ? (
                <span className="text-zinc-300 flex items-center gap-1 truncate max-w-md">
                  <span className="text-cyan-400">Step:</span> {taskState.currentStep.description}
                </span>
              ) : (
                <span className="text-zinc-500">In progress</span>
              )}
            </div>
          </div>
        </div>

        {/* Middle: Badges for Model, Skills, Tools */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {/* Active Model */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span className="truncate max-w-[120px]">{activeModelDisplayName}</span>
          </div>

          {/* Active Skills */}
          {taskState.activeSkills && taskState.activeSkills.length > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] text-purple-300">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>{taskState.activeSkills.length} Skills</span>
            </div>
          )}

          {/* Active Tools */}
          {taskState.activeTools && taskState.activeTools.length > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] text-amber-300">
              <Wrench className="w-3.5 h-3.5 text-amber-400" />
              <span>{taskState.activeTools.length} Tools</span>
            </div>
          )}

          {/* Progress Bar */}
          <div className="flex items-center gap-2 pl-2">
            <div className="w-16 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-[10px] text-zinc-400 font-mono">{progressPercent}%</span>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {onOpenDeveloperTrace && (
            <button
              onClick={onOpenDeveloperTrace}
              className="px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-zinc-300 hover:text-white transition flex items-center gap-1.5"
              title="Inspect developer execution trace and runtime telemetry"
            >
              <Terminal className="w-3 h-3 text-cyan-400" />
              <span className="hidden sm:inline">Trace</span>
            </button>
          )}

          {/* Hide / Background Button */}
          <button
            onClick={() => {
              setIsHidden(true);
              if (typeof window !== 'undefined') localStorage.setItem('dedsec_hud_hidden', 'true');
            }}
            className="px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-zinc-400 hover:text-zinc-200 transition flex items-center gap-1.5"
            title="Run task in background (Hide Banner)"
          >
            <EyeOff className="w-3 h-3 text-zinc-400" />
            <span className="hidden sm:inline">Hide</span>
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded-md hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition"
            aria-label="Toggle task roadmap view"
            title={isExpanded ? "Collapse roadmap" : "Expand roadmap"}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expanded Roadmap & Details Drawer */}
      {isExpanded && (
        <div className="max-w-5xl mx-auto px-4 pb-3 pt-1 border-t border-zinc-850/80 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs mt-2">
            {/* Column 1: Roadmap & Steps */}
            <div className="bg-zinc-900/50 p-3 rounded-lg border border-zinc-800/60">
              <div className="font-semibold text-zinc-300 mb-2 flex items-center justify-between">
                <span>Task Execution Plan</span>
                <span className="text-[10px] text-zinc-500 font-mono">
                  {completedCount}/{totalCount} Completed
                </span>
              </div>
              <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {taskState.completedWork.map((c, i) => (
                  <li key={`c-${i}`} className="flex items-start gap-2 text-zinc-400">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                    <span className="line-through text-zinc-500 truncate">{c}</span>
                  </li>
                ))}
                {taskState.currentStep && (
                  <li className="flex items-start gap-2 text-emerald-300 font-medium bg-emerald-500/10 p-1.5 rounded border border-emerald-500/20">
                    <Clock className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0 animate-spin" />
                    <span>{taskState.currentStep.description}</span>
                  </li>
                )}
                {taskState.pendingWork.map((p, i) => (
                  <li key={`p-${i}`} className="flex items-start gap-2 text-zinc-400">
                    <Circle className="w-3.5 h-3.5 text-zinc-600 mt-0.5 shrink-0" />
                    <span className="truncate">{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: Architectural Decisions & Constraints */}
            <div className="bg-zinc-900/50 p-3 rounded-lg border border-zinc-800/60">
              <div className="font-semibold text-zinc-300 mb-2 flex items-center justify-between">
                <span>Decisions & Constraints</span>
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {taskState.decisions && taskState.decisions.length > 0 ? (
                  taskState.decisions.map((d, i) => (
                    <div key={`d-${i}`} className="bg-zinc-950/60 p-2 rounded border border-zinc-850">
                      <div className="text-cyan-300 font-medium">{d.decision}</div>
                      {d.reason && <div className="text-[10px] text-zinc-500 mt-0.5">{d.reason}</div>}
                    </div>
                  ))
                ) : (
                  <div className="text-zinc-500 italic">No explicit constraints recorded yet.</div>
                )}
                {taskState.constraints && taskState.constraints.length > 0 && (
                  <div className="pt-1">
                    <span className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold block mb-1">
                      Constraints
                    </span>
                    {taskState.constraints.map((c, i) => (
                      <div key={`con-${i}`} className="text-zinc-400 text-[11px] flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-amber-400" />
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Column 3: Generated Artifacts & Tool Results */}
            <div className="bg-zinc-900/50 p-3 rounded-lg border border-zinc-800/60">
              <div className="font-semibold text-zinc-300 mb-2 flex items-center justify-between">
                <span>Artifacts & Files</span>
                <FileCode2 className="w-3.5 h-3.5 text-purple-400" />
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {artifacts.length > 0 ? (
                  artifacts.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setSelectedArtifact(a)}
                      className="w-full text-left p-2 rounded bg-zinc-950/60 hover:bg-zinc-850/80 border border-zinc-800 transition flex items-center justify-between group"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-mono text-zinc-300 text-[11px] truncate group-hover:text-purple-300">
                          {a.name}
                        </div>
                        <div className="text-[10px] text-zinc-500 capitalize">{a.type}</div>
                      </div>
                      <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300 shrink-0" />
                    </button>
                  ))
                ) : (
                  <div className="text-zinc-500 italic">No artifacts generated in this task yet.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Artifact Preview Modal */}
      {selectedArtifact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]">
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between bg-zinc-950">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-purple-400" />
                <span className="font-mono text-sm font-medium text-zinc-200">{selectedArtifact.name}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 uppercase">
                  {selectedArtifact.type}
                </span>
              </div>
              <button
                onClick={() => setSelectedArtifact(null)}
                className="text-zinc-400 hover:text-zinc-200 p-1"
              >
                ✕
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 font-mono text-xs text-zinc-300 bg-zinc-950/70 whitespace-pre-wrap select-text">
              {selectedArtifact.content}
            </div>
            <div className="px-4 py-2 border-t border-zinc-800 bg-zinc-950 flex justify-end">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(selectedArtifact.content);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
              >
                Copy Content
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
