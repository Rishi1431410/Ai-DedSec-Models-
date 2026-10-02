'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  X,
  Copy,
  Check,
  Zap,
  ArrowRight,
  Code,
  Sliders,
  RefreshCw,
  Search,
  PenTool,
  Calendar,
  Bot,
  Image as ImageIcon,
  Video as VideoIcon,
  Cpu,
  Layers,
  CheckCircle2
} from 'lucide-react';
import {
  PromptCowboyType,
  PROMPT_TYPES,
  detectPromptType,
  generatePromptTitle,
  enhancePromptCowboy,
  streamPromptCowboy,
  PromptCowboyResult
} from '@/lib/context/prompt-enhancer';

interface PromptEnhancerModalProps {
  isOpen: boolean;
  onClose: () => void;
  lazyInput: string;
  activeModelName?: string;
  onSendEnhanced: (enhancedText: string) => void;
  onSendLazy: (lazyText: string) => void;
  onInsertToComposer: (text: string) => void;
}

export const PromptEnhancerModal: React.FC<PromptEnhancerModalProps> = ({
  isOpen,
  onClose,
  lazyInput,
  activeModelName,
  onSendEnhanced,
  onSendLazy,
  onInsertToComposer
}) => {
  const [currentLazyInput, setCurrentLazyInput] = useState('');
  const [selectedType, setSelectedType] = useState<PromptCowboyType>('auto');
  const [viewMode, setViewMode] = useState<'prompt' | 'template'>('prompt');
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [copied, setCopied] = useState(false);
  const [preferredModel, setPreferredModel] = useState('auto-agent');
  
  // Output result
  const [enhancedResult, setEnhancedResult] = useState<PromptCowboyResult>({
    title: 'Optimized Prompt',
    type: 'auto',
    prompt: '',
    original: ''
  });
  const [editablePromptText, setEditablePromptText] = useState('');

  const abortControllerRef = useRef<AbortController | null>(null);

  // When modal opens or lazyInput changes
  useEffect(() => {
    if (isOpen && lazyInput.trim()) {
      setCurrentLazyInput(lazyInput);
      const inferred = detectPromptType(lazyInput);
      setSelectedType('auto');

      // 1. Immediately provide high-precision deterministic prompt so UI is never empty
      const immediate = enhancePromptCowboy(lazyInput, 'auto');
      setEnhancedResult(immediate);
      setEditablePromptText(immediate.prompt);

      // 2. Stream enhancement from API model
      triggerEnhancement(lazyInput, 'auto', preferredModel);
    }

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [isOpen, lazyInput]);

  const triggerEnhancement = async (
    raw: string,
    type: PromptCowboyType,
    modelId: string
  ) => {
    if (!raw.trim()) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setStatusText('Analyzing intent & predicting architecture...');

    try {
      let streamedBody = '';
      const result = await streamPromptCowboy({
        prompt: raw,
        type,
        modelId,
        onDelta: (_chunk, fullText) => {
          streamedBody = fullText;
          // Strip leading title line if present
          let cleanBody = fullText;
          if (cleanBody.startsWith('# ')) {
            const firstLineEnd = cleanBody.indexOf('\n');
            if (firstLineEnd > 2) {
              cleanBody = cleanBody.slice(firstLineEnd).trim();
            }
          }
          setEditablePromptText(cleanBody);
          setStatusText('Writing world-class prompt specifications...');
        },
        onStatus: (status) => {
          setStatusText(status);
        },
        signal: controller.signal
      });

      // Strip title line from prompt body if it still starts with '# '
      let cleanPrompt = result.prompt;
      if (cleanPrompt.startsWith('# ')) {
        const firstLineEnd = cleanPrompt.indexOf('\n');
        if (firstLineEnd > 2) {
          cleanPrompt = cleanPrompt.slice(firstLineEnd).trim();
        }
      }

      setEnhancedResult({
        ...result,
        prompt: cleanPrompt
      });
      setEditablePromptText(cleanPrompt);
      setIsGenerating(false);
      setStatusText('Prompt perfected and ready for execution.');
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.warn('AI enhancement fallback:', err);
      const fallback = enhancePromptCowboy(raw, type);
      setEnhancedResult(fallback);
      setEditablePromptText(fallback.prompt);
      setIsGenerating(false);
      setStatusText('Delivered high-precision optimized prompt.');
    }
  };

  const handleTypeSelect = (newType: PromptCowboyType) => {
    setSelectedType(newType);
    triggerEnhancement(currentLazyInput, newType, preferredModel);
  };

  const handleSuggestImprovements = () => {
    triggerEnhancement(currentLazyInput, selectedType, preferredModel);
  };

  const handleCopy = () => {
    const textToCopy = viewMode === 'template' && enhancedResult.template
      ? enhancedResult.template
      : editablePromptText;
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  const currentDisplayPrompt = viewMode === 'template' && enhancedResult.template
    ? enhancedResult.template
    : editablePromptText;

  const wordCount = currentDisplayPrompt ? currentDisplayPrompt.trim().split(/\s+/).length : 0;
  const tokenEstimate = Math.round(wordCount * 1.35);

  const getTypeIcon = (typeId: PromptCowboyType) => {
    switch (typeId) {
      case 'code': return Code;
      case 'research': return Search;
      case 'writing': return PenTool;
      case 'planning': return Calendar;
      case 'agent': return Bot;
      case 'image': return ImageIcon;
      case 'video': return VideoIcon;
      case 'automation': return Cpu;
      default: return Sparkles;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl bg-white dark:bg-[#15161b] border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-neutral-900 dark:text-neutral-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-neutral-200/80 dark:border-neutral-800/80 bg-neutral-50/70 dark:bg-[#1a1b22]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-amber-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight">Turn lazy prompts into great ones</h3>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  Prompt Cowboy Architecture
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Your cheat code to AI that just works — zero filler, pure executable intelligence.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Model Selector */}
            <select
              value={preferredModel}
              onChange={(e) => {
                const newModel = e.target.value;
                setPreferredModel(newModel);
                triggerEnhancement(currentLazyInput, selectedType, newModel);
              }}
              className="text-xs bg-neutral-100 dark:bg-[#22242d] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="auto-agent">⚡ Auto Best AI Model</option>
              <option value="gemini-3.6-flash">Gemini 3.6 Flash (Google AI)</option>
              <option value="codestral-latest">Codestral Latest (Mistral Code)</option>
              <option value="groq-llama-3.3-70b">Groq Llama 3.3 70B</option>
            </select>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2-Column Main Workspace */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
          {/* LEFT COLUMN: Inputs & Controls (Prompt Cowboy Left Pane) */}
          <div className="md:col-span-4 border-r border-neutral-200/80 dark:border-neutral-800/80 p-5 flex flex-col justify-between bg-neutral-50/40 dark:bg-[#17181f] overflow-y-auto">
            <div className="space-y-4">
              {/* Lazy Prompt Box */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5 block">
                  Lazy prompt
                </label>
                <div className="relative rounded-2xl bg-white dark:bg-[#20222a] border border-neutral-200 dark:border-neutral-700/80 p-3 shadow-xs focus-within:border-indigo-500 transition-colors">
                  <textarea
                    value={currentLazyInput}
                    onChange={(e) => setCurrentLazyInput(e.target.value)}
                    rows={6}
                    className="w-full text-xs bg-transparent text-neutral-800 dark:text-neutral-200 resize-none focus:outline-none leading-relaxed font-sans scrollbar-thin"
                    placeholder="Enter your rough, lazy prompt here..."
                  />
                  <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-2 border-t border-neutral-100 dark:border-neutral-700/60 mt-1">
                    <span>{currentLazyInput.length} chars</span>
                    <span>~{Math.round(currentLazyInput.split(/\s+/).filter(Boolean).length * 1.3)} tokens</span>
                  </div>
                </div>
              </div>

              {/* Prompt Type Selector Dropdown (Exact 10 types from Prompt Cowboy) */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5 block">
                  Prompt type
                </label>
                <div className="relative">
                  <select
                    value={selectedType}
                    onChange={(e) => handleTypeSelect(e.target.value as PromptCowboyType)}
                    className="w-full bg-white dark:bg-[#20222a] text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700/80 rounded-2xl p-3 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-xs"
                  >
                    {PROMPT_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} — {t.description}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Suggest Improvements Button */}
              <button
                onClick={handleSuggestImprovements}
                disabled={isGenerating || !currentLazyInput.trim()}
                className="w-full py-3 rounded-2xl bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-950 font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-amber-500" />
                    <span>Optimizing Prompt...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Suggest Improvements</span>
                  </>
                )}
              </button>
            </div>

            {/* Bottom Quick-Action */}
            <div className="pt-4 border-t border-neutral-200/60 dark:border-neutral-800/80 mt-4">
              <button
                onClick={() => {
                  onSendLazy(currentLazyInput);
                  onClose();
                }}
                className="w-full py-2 px-3 rounded-xl bg-neutral-200/50 dark:bg-[#20222a] hover:bg-neutral-200 dark:hover:bg-[#282a35] text-neutral-600 dark:text-neutral-400 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Skip enhancement and use raw prompt directly"
              >
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span>Use Lazy Prompt Directly</span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Enhanced Output Workspace (Prompt Cowboy Right Pane) */}
          <div className="md:col-span-8 flex flex-col justify-between p-6 overflow-y-auto bg-white dark:bg-[#131418]">
            <div className="space-y-4">
              {/* Output Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-100 dark:border-neutral-800">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
                    {enhancedResult.title || 'Optimized Prompt'}
                  </h2>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {statusText || 'AI Optimized'}
                    </span>
                    <span className="text-neutral-300 dark:text-neutral-700">•</span>
                    <span className="text-[11px] font-mono text-neutral-400">
                      {wordCount} words • ~{tokenEstimate} tokens
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Prompt vs Template Switcher */}
                  <div className="flex items-center bg-neutral-100 dark:bg-[#20222a] p-0.5 rounded-xl border border-neutral-200 dark:border-neutral-700/80">
                    <button
                      onClick={() => setViewMode('prompt')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        viewMode === 'prompt'
                          ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                          : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      Prompt
                    </button>
                    <button
                      onClick={() => setViewMode('template')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        viewMode === 'template'
                          ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                          : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      Template
                    </button>
                  </div>

                  {/* Copy Button */}
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-100 dark:bg-[#20222a] hover:bg-neutral-200 dark:hover:bg-[#282a35] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* Prompt Body Display (Editable) */}
              <div className="relative rounded-2xl bg-neutral-50/50 dark:bg-[#17181f] border border-neutral-200 dark:border-neutral-800 p-4 focus-within:border-indigo-500 transition-colors">
                <textarea
                  value={currentDisplayPrompt}
                  onChange={(e) => {
                    if (viewMode === 'prompt') {
                      setEditablePromptText(e.target.value);
                    }
                  }}
                  rows={14}
                  className="w-full text-xs font-mono leading-relaxed bg-transparent text-neutral-800 dark:text-neutral-200 resize-y focus:outline-none scrollbar-thin whitespace-pre-wrap"
                  placeholder="Generating perfect prompt..."
                />

                {isGenerating && (
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-700 text-indigo-300 text-[11px] font-mono shadow-md backdrop-blur-xs">
                    <RefreshCw className="w-3 h-3 animate-spin text-amber-400" />
                    <span>Streaming live...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-100 dark:border-neutral-800 mt-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#20222a] hover:bg-neutral-100 dark:hover:bg-[#282a35] text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Prompt'}</span>
                </button>

                <button
                  onClick={() => {
                    onInsertToComposer(editablePromptText);
                    onClose();
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#20222a] hover:bg-neutral-100 dark:hover:bg-[#282a35] text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 transition-colors cursor-pointer"
                  title="Insert into composer textarea so you can edit before sending"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Edit in Composer</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onSendEnhanced(editablePromptText);
                    onClose();
                  }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Run Enhanced Prompt in Chat</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
