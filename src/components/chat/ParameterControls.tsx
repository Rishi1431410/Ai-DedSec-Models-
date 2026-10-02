'use client';

import React, { useState } from 'react';
import {
  Sliders,
  X,
  RotateCcw,
  Zap,
  Cpu,
  Activity,
  Shield,
  Code2,
  Terminal,
  Sparkles,
  Layers,
  HelpCircle,
  Info,
  Settings2
} from 'lucide-react';

import { SystemMode } from '@/lib/types';

export type TuningTier = 'auto' | 'low' | 'high' | 'higher' | 'ultra' | 'custom';

export interface GenerationParameters {
  temperature: number;
  topP: number;
  topK: number;
  repeatPenalty: number;
  contextLimit: number;
  systemPromptPreset: string;
  tuningMode?: TuningTier;
}

interface ParameterControlsProps {
  isOpen: boolean;
  onClose: () => void;
  params: GenerationParameters;
  onChange: (params: GenerationParameters) => void;
  onUnloadModel?: () => void;
  currentTokensPerSec?: number;
  currentLatencyMs?: number;
  systemMode?: SystemMode;
}

export const TUNING_PRESETS: Record<'low' | 'high' | 'higher' | 'ultra', Omit<GenerationParameters, 'tuningMode'>> = {
  low: {
    temperature: 0.80,
    topP: 0.90,
    topK: 20,
    repeatPenalty: 1.10,
    contextLimit: 2048,
    systemPromptPreset: 'concise-terminal'
  },
  high: {
    temperature: 0.70,
    topP: 0.95,
    topK: 40,
    repeatPenalty: 1.10,
    contextLimit: 4096,
    systemPromptPreset: 'senior-architect'
  },
  higher: {
    temperature: 0.40,
    topP: 0.90,
    topK: 50,
    repeatPenalty: 1.10,
    contextLimit: 8192,
    systemPromptPreset: 'senior-architect'
  },
  ultra: {
    temperature: 0.20,
    topP: 0.85,
    topK: 60,
    repeatPenalty: 1.05,
    contextLimit: 32768,
    systemPromptPreset: 'dedsec-security'
  }
};

export function getAutoTuningForSystemMode(mode: SystemMode = 'single'): Omit<GenerationParameters, 'tuningMode'> {
  switch (mode) {
    case 'battle':
      return {
        temperature: 0.60,
        topP: 0.90,
        topK: 40,
        repeatPenalty: 1.15,
        contextLimit: 4096,
        systemPromptPreset: 'concise-terminal'
      };
    case 'agent':
      return {
        temperature: 0.20,
        topP: 0.85,
        topK: 30,
        repeatPenalty: 1.05,
        contextLimit: 32768,
        systemPromptPreset: 'dedsec-security'
      };
    case 'coop':
      return {
        temperature: 0.50,
        topP: 0.90,
        topK: 50,
        repeatPenalty: 1.10,
        contextLimit: 16384,
        systemPromptPreset: 'creative-brainstormer'
      };
    case 'single':
    default:
      return {
        temperature: 0.70,
        topP: 0.95,
        topK: 40,
        repeatPenalty: 1.10,
        contextLimit: 4096,
        systemPromptPreset: 'senior-architect'
      };
  }
}

export const SYSTEM_PERSONA_PRESETS = [
  {
    id: 'dedsec-security',
    name: 'Dedsec Security Researcher',
    icon: Shield,
    role: 'Cybersecurity & CTF',
    description: 'Decompilation, buffer overflow mitigations, YARA rules, and defensive analysis.',
    prompt: 'You are Dedsec, an elite defensive cybersecurity and offensive security researcher. Be razor-sharp, objective, and provide exact decompilation, buffer overflow mitigations, and YARA rules without preaching.'
  },
  {
    id: 'senior-architect',
    name: 'Senior Full-Stack Architect',
    icon: Code2,
    role: 'Software Engineering',
    description: 'Clean modular architecture, strict TypeScript types, and zero-allocation logic.',
    prompt: 'You are a Principal Software Architect. Prioritize modular clean architecture, strict TypeScript types, zero-allocation algorithms, and secure error boundaries.'
  },
  {
    id: 'concise-terminal',
    name: 'Concise Terminal Operator',
    icon: Terminal,
    role: 'CLI & Scripting',
    description: 'Hyper-concise terminal commands and code blocks without pleasantries or fluff.',
    prompt: 'Provide direct, hyper-concise terminal commands and code blocks. Avoid pleasantries and explanations unless explicitly requested.'
  },
  {
    id: 'creative-brainstormer',
    name: 'Reasoning & Ideation',
    icon: Sparkles,
    role: 'Analysis & Design',
    description: 'Exploratory ideation, multi-faceted tradeoff analysis, and system architecture planning.',
    prompt: 'You are an insightful technical strategist. Explore alternative approaches, highlight architectural tradeoffs, and deliver creative solutions with structured clarity.'
  }
];

export const ParameterControls: React.FC<ParameterControlsProps> = ({
  isOpen,
  onClose,
  params,
  onChange,
  onUnloadModel,
  currentTokensPerSec = 65,
  currentLatencyMs = 42,
  systemMode = 'single'
}) => {
  const [activeHelp, setActiveHelp] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentTuningMode: TuningTier = params.tuningMode || 'auto';

  const handleSelectTuningMode = (mode: TuningTier) => {
    if (mode === 'auto') {
      const autoParams = getAutoTuningForSystemMode(systemMode);
      onChange({
        ...params,
        ...autoParams,
        tuningMode: 'auto'
      });
    } else if (mode === 'low' || mode === 'high' || mode === 'higher' || mode === 'ultra') {
      const preset = TUNING_PRESETS[mode];
      onChange({
        ...params,
        ...preset,
        tuningMode: mode
      });
    }
  };

  const handleReset = () => {
    const autoParams = getAutoTuningForSystemMode(systemMode);
    onChange({
      ...params,
      ...autoParams,
      tuningMode: 'auto'
    });
  };

  const toggleHelp = (key: string) => {
    setActiveHelp((prev) => (prev === key ? null : key));
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
        onClick={onClose}
      />
      <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 bg-white dark:bg-[#151515] border-l border-[#e5e5e5] dark:border-neutral-800 shadow-2xl flex flex-col font-sans text-[#0d0d0d] dark:text-neutral-100 animate-in slide-in-from-right duration-200 select-none">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#e5e5e5] dark:border-neutral-800 bg-[#fafafa] dark:bg-[#1a1a1a] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div 
            className="w-7 h-7 rounded-lg flex items-center justify-center shadow-xs"
            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
          >
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white tracking-tight">
              Inference Tuner & Sampling
            </h2>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Parameters, intelligence tier & auto mode sync</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleReset}
            title="Reset to recommended mode defaults"
            className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Realtime Generation Telemetry */}
      <div className="px-5 py-3 bg-[#f7f7f8] dark:bg-[#1a1a1a] border-b border-[#e5e5e5] dark:border-neutral-800 grid grid-cols-2 gap-2.5 text-xs">
        <div className="p-2.5 rounded-xl bg-white dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              <span className="text-[11px] font-medium">THROUGHPUT</span>
            </div>
            <button onClick={() => toggleHelp('throughput')} className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200">
              <HelpCircle className="w-3 h-3" />
            </button>
          </div>
          <div className="text-base font-bold text-neutral-900 dark:text-white">{currentTokensPerSec} <span className="text-xs font-normal text-neutral-500">t/s</span></div>
          {activeHelp === 'throughput' && (
            <p className="mt-1.5 text-[10px] text-neutral-600 dark:text-neutral-300 bg-neutral-50 dark:bg-neutral-900 p-1.5 rounded border border-neutral-200 dark:border-neutral-700">
              Tokens per second generated by the model. Higher is faster (60+ t/s feels instant).
            </p>
          )}
        </div>

        <div className="p-2.5 rounded-xl bg-white dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-[11px] font-medium">TTFT LATENCY</span>
            </div>
            <button onClick={() => toggleHelp('ttft')} className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200">
              <HelpCircle className="w-3 h-3" />
            </button>
          </div>
          <div className="text-base font-bold text-neutral-900 dark:text-white">{currentLatencyMs} <span className="text-xs font-normal text-neutral-500">ms</span></div>
          {activeHelp === 'ttft' && (
            <p className="mt-1.5 text-[10px] text-neutral-600 dark:text-neutral-300 bg-neutral-50 dark:bg-neutral-900 p-1.5 rounded border border-neutral-200 dark:border-neutral-700">
              Time to First Token: Milliseconds before the model streams the first word.
            </p>
          )}
        </div>
      </div>

      {/* Sliders & Definitions Container */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
        {/* Intelligence Tier / Mode Selector: Auto, Low, High, Higher, Ultra */}
        <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#1e1e1e] border border-[#e5e5e5] dark:border-neutral-800 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-xs text-neutral-900 dark:text-white">
              <Sliders className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              <span>INTELLIGENCE & TUNING MODE</span>
            </div>
            <span 
              className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
                borderColor: 'var(--accent-soft-border)'
              }}
            >
              {currentTuningMode === 'auto' ? `⚡ Auto (${systemMode})` : currentTuningMode}
            </span>
          </div>

          {/* 5-Button Mode Selector */}
          <div className="grid grid-cols-5 gap-1 p-1 bg-white dark:bg-[#141414] rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-inner">
            {(['auto', 'low', 'high', 'higher', 'ultra'] as const).map((mode) => {
              const isSelected = currentTuningMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleSelectTuningMode(mode)}
                  className={`py-1.5 px-0.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer capitalize flex items-center justify-center gap-0.5 ${
                    isSelected
                      ? 'shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                  style={isSelected ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                  title={
                    mode === 'auto'
                      ? 'Automatically syncs parameters to the active system mode'
                      : `${mode.toUpperCase()} preset`
                  }
                >
                  {mode === 'auto' && <Zap className="w-2.5 h-2.5 shrink-0" style={{ color: isSelected ? 'var(--accent-btn-text)' : 'var(--accent-primary)' }} />}
                  <span className="truncate">{mode}</span>
                </button>
              );
            })}
          </div>

          {/* Profile Explanatory Card */}
          <div className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-300 bg-white dark:bg-[#161616] p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800">
            {currentTuningMode === 'auto' && (
              <div>
                <div className="font-semibold text-neutral-900 dark:text-white flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 inline shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <span>Auto Mode Sync ({systemMode.toUpperCase()}):</span>
                </div>
                <p className="mt-1 text-neutral-500 dark:text-neutral-400 text-[10px]">
                  {systemMode === 'battle' && '⚡ High-speed, lower-penalty shootout profile (Temp 0.6, 4k ctx) for rapid comparative analysis.'}
                  {systemMode === 'agent' && '🎯 Deep reasoning & zero hallucination (Temp 0.2, 32k ctx) with Dedsec Security system steering.'}
                  {systemMode === 'coop' && '🤝 Creative synthesis profile (Temp 0.5, 16k ctx) designed for multi-model consensus.'}
                  {systemMode === 'single' && '✨ Standard balanced production profile (Temp 0.7, 4k ctx) with Senior Architect steering.'}
                </p>
              </div>
            )}
            {currentTuningMode === 'low' && (
              <div>
                <div className="font-semibold text-neutral-900 dark:text-white">Low Reasoning Profile:</div>
                <p className="mt-1 text-neutral-500 dark:text-neutral-400 text-[10px]">
                  Lower temperature (0.3) and higher repeat penalty. Ideal for raw deterministic classification and fast responses.
                </p>
              </div>
            )}
            {currentTuningMode === 'high' && (
              <div>
                <div className="font-semibold text-neutral-900 dark:text-white">High Reasoning Profile:</div>
                <p className="mt-1 text-neutral-500 dark:text-neutral-400 text-[10px]">
                  Optimal for code architecture, complex debugging, and security threat evaluation (Temp 0.2, 32k ctx).
                </p>
              </div>
            )}
            {currentTuningMode === 'higher' && (
              <div>
                <div className="font-semibold text-neutral-900 dark:text-white">Higher Balanced Profile:</div>
                <p className="mt-1 text-neutral-500 dark:text-neutral-400 text-[10px]">
                  Higher creative ceiling (Temp 0.9, Top-P 0.95) with mild penalty for expansive brainstorming and writing.
                </p>
              </div>
            )}
            {currentTuningMode === 'ultra' && (
              <div>
                <div className="font-semibold text-neutral-900 dark:text-white">Ultra Frontier Profile:</div>
                <p className="mt-1 text-neutral-500 dark:text-neutral-400 text-[10px]">
                  Maximized temperature (1.2), maximum context window (32k), and balanced repetition for complex emergent agent flows.
                </p>
              </div>
            )}
            {currentTuningMode === 'custom' && (
              <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-[10px]">
                <Settings2 className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>Custom parameter overrides active. Switch to any preset above to reset.</span>
              </div>
            )}
          </div>
        </div>

        {/* System Prompt Presets Selector */}
        <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#1e1e1e] border border-[#e5e5e5] dark:border-neutral-800 space-y-2.5">
          <div className="flex justify-between items-center">
            <label className="font-semibold text-neutral-900 dark:text-white text-xs flex items-center gap-1.5">
              <span>PERSONA PRESET</span>
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
            </label>
            <span className="text-[10px] text-neutral-500 dark:text-neutral-400">System prompt steering</span>
          </div>

          <div className="space-y-1.5">
            {SYSTEM_PERSONA_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const isSelected = params.systemPromptPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => onChange({ ...params, systemPromptPreset: preset.id, tuningMode: 'custom' })}
                  className={`w-full text-left p-2.5 rounded-xl text-xs flex items-start gap-2.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'shadow-sm font-medium'
                      : 'bg-[#f9f9f9] dark:bg-[#161616] border border-[#e5e5e5] dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                  style={isSelected ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                >
                  <Icon 
                    className="w-4 h-4 mt-0.5 flex-shrink-0" 
                    style={{ color: isSelected ? 'var(--accent-btn-text)' : undefined }} 
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate" style={{ color: isSelected ? 'var(--accent-btn-text)' : undefined }}>
                      {preset.name}
                    </div>
                    <div 
                      className="text-[10px] line-clamp-1 text-neutral-500 dark:text-neutral-400"
                      style={{ color: isSelected ? 'var(--accent-btn-text)' : undefined, opacity: isSelected ? 0.85 : undefined }}
                    >
                      {preset.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Temperature */}
        <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#1e1e1e] border border-[#e5e5e5] dark:border-neutral-800 space-y-2">
          <div className="flex justify-between items-center">
            <div>
              <span className="font-semibold text-neutral-900 dark:text-white">Temperature</span>
              <span className="ml-2 text-[10px] text-neutral-500 dark:text-neutral-400">Default: 0.70</span>
            </div>
            <span className="text-xs font-bold bg-white dark:bg-[#252525] px-2 py-0.5 rounded-md border border-[#e5e5e5] dark:border-neutral-700 text-neutral-900 dark:text-white shadow-sm">
              {params.temperature.toFixed(2)}
            </span>
          </div>

          <input
            type="range"
            min="0.0"
            max="2.0"
            step="0.05"
            value={params.temperature}
            onChange={(e) => onChange({ ...params, temperature: parseFloat(e.target.value), tuningMode: 'custom' })}
            className="w-full bg-neutral-200 dark:bg-neutral-700 cursor-pointer h-1.5 rounded-lg"
            style={{ accentColor: 'var(--accent-primary)' }}
          />

          <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400 font-medium">
            <span>Deterministic (0.1)</span>
            <span>Balanced (0.7)</span>
            <span>Creative (1.5)</span>
          </div>

          {/* Inline Definition Box */}
          <div className="mt-2 pt-2 border-t border-neutral-200/80 dark:border-neutral-800 text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1">
            <div className="font-medium text-neutral-800 dark:text-neutral-200">What it does:</div>
            <p>Controls randomness. Lower values produce predictable, factual text. Higher values produce creative, varied answers.</p>
            <div className="font-medium text-neutral-800 dark:text-neutral-200 mt-1">Which is better:</div>
            <p className="text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 p-1.5 rounded border border-emerald-100 dark:border-emerald-900">
              • <strong>0.1 - 0.2:</strong> Best for Python/JS coding, math, and security audits (prevents hallucinations).<br/>
              • <strong>0.7:</strong> Best for general assistant chat.<br/>
              • <strong>1.2+:</strong> Best for creative storytelling and brainstorming.
            </p>
          </div>
        </div>

        {/* Top-P (Nucleus Sampling) */}
        <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#1e1e1e] border border-[#e5e5e5] dark:border-neutral-800 space-y-2">
          <div className="flex justify-between items-center">
            <div>
              <span className="font-semibold text-neutral-900 dark:text-white">Top-P (Nucleus)</span>
              <span className="ml-2 text-[10px] text-neutral-500 dark:text-neutral-400">Default: 0.95</span>
            </div>
            <span className="text-xs font-bold bg-white dark:bg-[#252525] px-2 py-0.5 rounded-md border border-[#e5e5e5] dark:border-neutral-700 text-neutral-900 dark:text-white shadow-sm">
              {params.topP.toFixed(2)}
            </span>
          </div>

          <input
            type="range"
            min="0.1"
            max="1.0"
            step="0.05"
            value={params.topP}
            onChange={(e) => onChange({ ...params, topP: parseFloat(e.target.value), tuningMode: 'custom' })}
            className="w-full bg-neutral-200 dark:bg-neutral-700 cursor-pointer h-1.5 rounded-lg"
            style={{ accentColor: 'var(--accent-primary)' }}
          />

          {/* Inline Definition Box */}
          <div className="mt-2 pt-2 border-t border-neutral-200/80 dark:border-neutral-800 text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1">
            <div className="font-medium text-neutral-800 dark:text-neutral-200">What it does:</div>
            <p>Dynamically selects candidate words comprising top cumulative probability P.</p>
            <div className="font-medium text-neutral-800 dark:text-neutral-200 mt-1">Which is better:</div>
            <p className="p-1.5 rounded border" style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)', color: 'var(--accent-text)' }}>
              • <strong>0.90 - 0.95:</strong> Standard recommendation. Strips obscure tokens while keeping vocabulary natural.<br/>
              • <strong>0.50 - 0.70:</strong> High focus mode for technical documentation.
            </p>
          </div>
        </div>

        {/* Top-K Sampling */}
        <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#1e1e1e] border border-[#e5e5e5] dark:border-neutral-800 space-y-2">
          <div className="flex justify-between items-center">
            <div>
              <span className="font-semibold text-neutral-900 dark:text-white">Top-K</span>
              <span className="ml-2 text-[10px] text-neutral-500 dark:text-neutral-400">Default: 40</span>
            </div>
            <span className="text-xs font-bold bg-white dark:bg-[#252525] px-2 py-0.5 rounded-md border border-[#e5e5e5] dark:border-neutral-700 text-neutral-900 dark:text-white shadow-sm">
              {params.topK}
            </span>
          </div>

          <input
            type="range"
            min="1"
            max="100"
            step="1"
            value={params.topK}
            onChange={(e) => onChange({ ...params, topK: parseInt(e.target.value), tuningMode: 'custom' })}
            className="w-full bg-neutral-200 dark:bg-neutral-700 cursor-pointer h-1.5 rounded-lg"
            style={{ accentColor: 'var(--accent-primary)' }}
          />

          {/* Inline Definition Box */}
          <div className="mt-2 pt-2 border-t border-neutral-200/80 dark:border-neutral-800 text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1">
            <div className="font-medium text-neutral-800 dark:text-neutral-200">What it does:</div>
            <p>Hard-limits the token candidate pool strictly to the K most likely tokens.</p>
            <div className="font-medium text-neutral-800 dark:text-neutral-200 mt-1">Which is better:</div>
            <p className="text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 p-1.5 rounded border border-neutral-200 dark:border-neutral-700">
              • <strong>20 - 40:</strong> Best for programming and logic.<br/>
              • <strong>60 - 80:</strong> Provides richer adjectives for creative writing.
            </p>
          </div>
        </div>

        {/* Repeat Penalty */}
        <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#1e1e1e] border border-[#e5e5e5] dark:border-neutral-800 space-y-2">
          <div className="flex justify-between items-center">
            <div>
              <span className="font-semibold text-neutral-900 dark:text-white">Repeat Penalty</span>
              <span className="ml-2 text-[10px] text-neutral-500 dark:text-neutral-400">Default: 1.10</span>
            </div>
            <span className="text-xs font-bold bg-white dark:bg-[#252525] px-2 py-0.5 rounded-md border border-[#e5e5e5] dark:border-neutral-700 text-neutral-900 dark:text-white shadow-sm">
              {params.repeatPenalty.toFixed(2)}
            </span>
          </div>

          <input
            type="range"
            min="1.0"
            max="1.5"
            step="0.02"
            value={params.repeatPenalty}
            onChange={(e) => onChange({ ...params, repeatPenalty: parseFloat(e.target.value), tuningMode: 'custom' })}
            className="w-full bg-neutral-200 dark:bg-neutral-700 cursor-pointer h-1.5 rounded-lg"
            style={{ accentColor: 'var(--accent-primary)' }}
          />

          {/* Inline Definition Box */}
          <div className="mt-2 pt-2 border-t border-neutral-200/80 dark:border-neutral-800 text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1">
            <div className="font-medium text-neutral-800 dark:text-neutral-200">What it does:</div>
            <p>Penalizes the model from repeating words, repetitive sentences, or getting trapped in loops.</p>
            <div className="font-medium text-neutral-800 dark:text-neutral-200 mt-1">Which is better:</div>
            <p className="text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 p-1.5 rounded border border-amber-100 dark:border-amber-900">
              • <strong>1.05 - 1.15:</strong> Sweet spot. Prevents looping without mangling coding syntax (repeated brackets, identifiers).<br/>
              • <strong>&gt; 1.25:</strong> Avoid, as it can degrade syntax by avoiding valid repeated variable names.
            </p>
          </div>
        </div>

        {/* Context Window Limit */}
        <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#1e1e1e] border border-[#e5e5e5] dark:border-neutral-800 space-y-2">
          <div className="flex justify-between items-center">
            <div>
              <span className="font-semibold text-neutral-900 dark:text-white">Context Limit</span>
              <span className="ml-2 text-[10px] text-neutral-500 dark:text-neutral-400">Default: 4k</span>
            </div>
            <span className="text-xs font-bold bg-white dark:bg-[#252525] px-2 py-0.5 rounded-md border border-[#e5e5e5] dark:border-neutral-700 text-neutral-900 dark:text-white shadow-sm">
              {params.contextLimit.toLocaleString()} ctx
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[2048, 4096, 8192, 32768].map((ctx) => {
              const isSelected = params.contextLimit === ctx;
              return (
                <button
                  key={ctx}
                  onClick={() => onChange({ ...params, contextLimit: ctx, tuningMode: 'custom' })}
                  className={`py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'shadow-sm'
                      : 'bg-white dark:bg-[#161616] border-[#e5e5e5] dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                  style={isSelected ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)', borderColor: 'var(--accent-primary)' } : undefined}
                >
                  {ctx > 1000 ? `${ctx / 1024}k` : ctx}
                </button>
              );
            })}
          </div>

          {/* Inline Definition Box */}
          <div className="mt-2 pt-2 border-t border-neutral-200/80 dark:border-neutral-800 text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1">
            <div className="font-medium text-neutral-800 dark:text-neutral-200">What it does:</div>
            <p>Maximum token buffer reserved in GPU VRAM and RAM for conversation history.</p>
            <div className="font-medium text-neutral-800 dark:text-neutral-200 mt-1">Which is better:</div>
            <p className="p-1.5 rounded border" style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)', color: 'var(--accent-text)' }}>
              • <strong>4,096 (4k):</strong> Best for RTX 3050 (4GB VRAM) for ultra-fast generation without out-of-memory errors.<br/>
              • <strong>8k - 32k:</strong> Use when pasting large codebase files, if you have 16GB+ system RAM.
            </p>
          </div>
        </div>
      </div>

      {/* Footer: Model Slot Unload Button */}
      {onUnloadModel && (
        <div className="p-4 border-t border-[#e5e5e5] dark:border-neutral-800 bg-[#fafafa] dark:bg-[#1a1a1a]">
          <button
            onClick={onUnloadModel}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
          >
            <Cpu className="w-4 h-4" />
            <span>Unload Model from VRAM</span>
          </button>
        </div>
      )}
    </div>
    </>
  );
};
