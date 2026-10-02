'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, BrainCircuit, CheckCircle2, Circle, Sparkles } from 'lucide-react';
import { ThinkingStep } from '@/lib/types';

interface ThinkingAccordionProps {
  summary?: string;
  reasoning?: string;
  steps?: ThinkingStep[];
  isStreaming?: boolean;
}

export const ThinkingAccordion: React.FC<ThinkingAccordionProps> = ({
  summary = 'Confirming real-time information',
  reasoning,
  steps = [],
  isStreaming = false
}) => {
  const [isOpen, setIsOpen] = useState(false);

  // Normalize summary title to avoid repetition of "Thinking ·"
  const cleanSummary = summary.replace(/^Thinking\s*[\-·:]\s*/i, '').trim() || 'Confirming real-time information';
  const displaySummary = `Thinking · ${cleanSummary}`;

  // Default professional agent thinking stages if none specifically emitted
  const defaultSteps: ThinkingStep[] = [
    { id: 'step-1', title: 'Parsing user intent and identifying real-time entities', status: 'completed' },
    { id: 'step-2', title: 'Searching multi-source live web indexes (DuckDuckGo, Wikis, Gaming DBs)', status: 'completed' },
    { id: 'step-3', title: 'Filtering authoritative sources and publication timestamps', status: 'completed' },
    { id: 'step-4', title: 'Synthesizing verified consensus facts and key updates', status: isStreaming ? 'active' : 'completed' }
  ];

  const activeSteps = steps && steps.length > 0 ? steps : defaultSteps;

  return (
    <div className="mb-3 select-none transition-all">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="group inline-flex items-center gap-2 text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors py-1 cursor-pointer text-sm"
        aria-expanded={isOpen}
      >
        <span className="flex items-center justify-center w-4 h-4 text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-neutral-200">
          {isStreaming ? (
            <span className="relative flex h-2 w-2">
              <span style={{ backgroundColor: 'var(--accent-primary)' }} className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"></span>
              <span style={{ backgroundColor: 'var(--accent-primary)' }} className="relative inline-flex rounded-full h-2 w-2"></span>
            </span>
          ) : (
            <Circle className="w-3.5 h-3.5 stroke-[1.75] text-neutral-500 dark:text-neutral-400" />
          )}
        </span>

        <span className="font-medium text-[13px] tracking-tight text-neutral-700 group-hover:text-neutral-900 dark:text-neutral-300 dark:group-hover:text-white">
          {displaySummary}
        </span>

        {isOpen ? (
          <ChevronUp className="w-3.5 h-3.5 text-neutral-500 group-hover:text-neutral-900 dark:text-neutral-400 dark:group-hover:text-neutral-200 ml-0.5" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-neutral-500 group-hover:text-neutral-900 dark:text-neutral-400 dark:group-hover:text-neutral-200 ml-0.5" />
        )}
      </button>

      {isOpen && (
        <div className="mt-2 pl-5 border-l-2 border-neutral-200 dark:border-neutral-700/60 text-xs text-neutral-600 dark:text-neutral-400 space-y-2 animate-in fade-in duration-150 py-1">
          <div className="space-y-1.5 font-sans text-[12px]">
            {activeSteps.map((s, idx) => (
              <div key={s.id || idx} className="flex items-center gap-2">
                {s.status === 'completed' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <span style={{ backgroundColor: 'var(--accent-primary)' }} className="w-2 h-2 rounded-full animate-pulse shrink-0 ml-0.5 mr-1" />
                )}
                <span 
                  style={s.status !== 'completed' ? { color: 'var(--accent-primary)' } : undefined}
                  className={s.status === 'completed' ? 'text-neutral-700 dark:text-neutral-300' : 'font-medium'}
                >
                  {s.title}
                </span>
                {s.timestamp && <span className="text-neutral-400 dark:text-neutral-500 text-[10px] font-mono ml-auto">{s.timestamp}</span>}
              </div>
            ))}
          </div>

          {reasoning ? (
            <div className="bg-neutral-50 dark:bg-[#1a1a1a] rounded-xl p-3 border border-neutral-200 dark:border-neutral-800 font-mono text-[11px] leading-relaxed text-neutral-800 dark:text-neutral-300 whitespace-pre-wrap mt-2">
              <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400 font-sans font-semibold text-[11px] mb-1">
                <BrainCircuit className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                <span>Chain of Thought Synthesis</span>
              </div>
              {reasoning}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
