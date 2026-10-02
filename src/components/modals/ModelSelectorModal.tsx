'use client';

import React, { useState, useRef } from 'react';
import { ModelRecord } from '@/lib/types';
import {
  X,
  Check,
  Search,
  HardDrive,
  Cloud,
  Sparkles,
  Zap,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gift,
  Eye,
  Brain,
  Code2,
  Layers,
  Filter,
  Globe
} from 'lucide-react';

export type CapabilityFilter = 'FREE' | 'VISION' | 'REASONING' | 'CODE' | 'FAST' | 'LONG_CONTEXT';

export interface CapabilityConfigItem {
  id: CapabilityFilter;
  label: string;
  icon: React.FC<{ className?: string }>;
  activeColor: string;
  baseColor: string;
  desc: string;
}

export const CAPABILITY_ITEMS: CapabilityConfigItem[] = [
  {
    id: 'FREE',
    label: 'Free Tier',
    icon: Gift,
    activeColor: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
    baseColor: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
    desc: 'Free Tier and Local models'
  },
  {
    id: 'VISION',
    label: 'Vision',
    icon: Eye,
    activeColor: 'bg-purple-600 text-white border-purple-600 shadow-sm',
    baseColor: 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100',
    desc: 'Multimodal Vision and image inputs'
  },
  {
    id: 'REASONING',
    label: 'Deep Reasoning',
    icon: Brain,
    activeColor: 'bg-indigo-600 text-white border-indigo-600 shadow-sm',
    baseColor: 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100',
    desc: 'Deep Chain-of-Thought & Reasoning models'
  },
  {
    id: 'CODE',
    label: 'Code Expert',
    icon: Code2,
    activeColor: 'bg-amber-600 text-white border-amber-600 shadow-sm',
    baseColor: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100',
    desc: 'Specialized in coding and software development'
  },
  {
    id: 'FAST',
    label: 'Ultra Fast',
    icon: Zap,
    activeColor: 'bg-cyan-600 text-white border-cyan-600 shadow-sm',
    baseColor: 'bg-cyan-50 text-cyan-900 border-cyan-200 hover:bg-cyan-100',
    desc: 'Ultra-low latency & fast inference'
  },
  {
    id: 'LONG_CONTEXT',
    label: '1M+ Context',
    icon: Layers,
    activeColor: 'bg-slate-800 text-white border-slate-800 shadow-sm',
    baseColor: 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200',
    desc: '500K - 1M+ token context window models'
  }
];

interface ModelSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  models: ModelRecord[];
  activeModelId: string;
  onSelectModel: (modelId: string) => void;
  onRefreshModels?: () => void;
  onOpenModelsLibrary?: () => void;
  onOpenSettings?: () => void;
}

export const ModelSelectorModal: React.FC<ModelSelectorModalProps> = ({
  isOpen,
  onClose,
  models,
  activeModelId,
  onSelectModel,
  onOpenModelsLibrary,
  onOpenSettings
}) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'LOCAL' | 'CLOUD'>('ALL');
  const [selectedProvider, setSelectedProvider] = useState<string>('ALL');
  const [selectedCapabilities, setSelectedCapabilities] = useState<CapabilityFilter[]>([]);

  const toggleCapability = (cap: CapabilityFilter) => {
    setSelectedCapabilities((prev) =>
      prev.includes(cap) ? prev.filter((c) => c !== cap) : [...prev, cap]
    );
  };

  // 1. Provider Badges Ribbon: Mouse Hold & Drag to Scroll State
  const providerRibbonRef = useRef<HTMLDivElement>(null);
  const [provMouseDown, setProvMouseDown] = useState(false);
  const [provStartX, setProvStartX] = useState(0);
  const [provScrollLeft, setProvScrollLeft] = useState(0);
  const [provDragMoved, setProvDragMoved] = useState(false);

  const handleProvMouseDown = (e: React.MouseEvent) => {
    if (!providerRibbonRef.current) return;
    setProvMouseDown(true);
    setProvDragMoved(false);
    setProvStartX(e.pageX - providerRibbonRef.current.offsetLeft);
    setProvScrollLeft(providerRibbonRef.current.scrollLeft);
  };

  const handleProvMouseMove = (e: React.MouseEvent) => {
    if (!provMouseDown || !providerRibbonRef.current) return;
    e.preventDefault();
    const x = e.pageX - providerRibbonRef.current.offsetLeft;
    const walk = (x - provStartX) * 1.5;
    if (Math.abs(walk) > 4) {
      setProvDragMoved(true);
    }
    providerRibbonRef.current.scrollLeft = provScrollLeft - walk;
  };

  const handleProvMouseUp = () => {
    setProvMouseDown(false);
  };

  const handleProvWheel = (e: React.WheelEvent) => {
    if (providerRibbonRef.current && e.deltaY !== 0) {
      providerRibbonRef.current.scrollBy({ left: e.deltaY * 1.2, behavior: 'smooth' });
    }
  };

  const handleProvSlideLeft = () => {
    providerRibbonRef.current?.scrollBy({ left: -220, behavior: 'smooth' });
  };

  const handleProvSlideRight = () => {
    providerRibbonRef.current?.scrollBy({ left: 220, behavior: 'smooth' });
  };

  // 2. Features Ribbon: Mouse Hold & Drag to Scroll State
  const featuresRibbonRef = useRef<HTMLDivElement>(null);
  const [featMouseDown, setFeatMouseDown] = useState(false);
  const [featStartX, setFeatStartX] = useState(0);
  const [featScrollLeft, setFeatScrollLeft] = useState(0);
  const [featDragMoved, setFeatDragMoved] = useState(false);

  const handleFeatMouseDown = (e: React.MouseEvent) => {
    if (!featuresRibbonRef.current) return;
    setFeatMouseDown(true);
    setFeatDragMoved(false);
    setFeatStartX(e.pageX - featuresRibbonRef.current.offsetLeft);
    setFeatScrollLeft(featuresRibbonRef.current.scrollLeft);
  };

  const handleFeatMouseMove = (e: React.MouseEvent) => {
    if (!featMouseDown || !featuresRibbonRef.current) return;
    e.preventDefault();
    const x = e.pageX - featuresRibbonRef.current.offsetLeft;
    const walk = (x - featStartX) * 1.5;
    if (Math.abs(walk) > 4) {
      setFeatDragMoved(true);
    }
    featuresRibbonRef.current.scrollLeft = featScrollLeft - walk;
  };

  const handleFeatMouseUp = () => {
    setFeatMouseDown(false);
  };

  const handleFeatWheel = (e: React.WheelEvent) => {
    if (featuresRibbonRef.current && e.deltaY !== 0) {
      featuresRibbonRef.current.scrollBy({ left: e.deltaY * 1.2, behavior: 'smooth' });
    }
  };

  const handleFeatSlideLeft = () => {
    featuresRibbonRef.current?.scrollBy({ left: -200, behavior: 'smooth' });
  };

  const handleFeatSlideRight = () => {
    featuresRibbonRef.current?.scrollBy({ left: 200, behavior: 'smooth' });
  };

  if (!isOpen) return null;

  // STRICT FILTERING: Only models with active, valid API keys or active local engines
  const validConfiguredModels = models.filter((m) => m.isAvailable !== false);

  // Distinct providers strictly from configured models (exclude internal auto router from provider chips)
  const distinctProviders = Array.from(
    new Set(
      validConfiguredModels
        .filter((m) => m.id !== 'auto-agent' && m.providerId !== 'auto')
        .map((m) => m.providerName || m.providerId)
    )
  ).filter(Boolean);

  // Cross-Filtered Counts:
  // Models belonging to selected provider (or all if ALL)
  const modelsInSelectedProvider =
    selectedProvider === 'ALL'
      ? validConfiguredModels
      : validConfiguredModels.filter(
          (m) => (m.providerName || m.providerId) === selectedProvider
        );

  // Capability counts contextual to the active provider selection
  const capabilityCounts = {
    free: modelsInSelectedProvider.filter((m) => m.isFree).length,
    vision: modelsInSelectedProvider.filter((m) => m.supportsVision).length,
    reasoning: modelsInSelectedProvider.filter((m) => m.isReasoning).length,
    code: modelsInSelectedProvider.filter((m) => m.isCode).length,
    fast: modelsInSelectedProvider.filter((m) => m.isFast).length,
    longContext: modelsInSelectedProvider.filter((m) => m.isLongContext).length
  };

  // Provider counts contextual to the active feature selection
  const getProviderMatchingCount = (provName: string) => {
    const provModels = validConfiguredModels.filter(
      (m) => (m.providerName || m.providerId) === provName
    );
    if (selectedCapabilities.length === 0) return provModels.length;
    return provModels.filter((m) => {
      if (selectedCapabilities.includes('FREE') && !m.isFree) return false;
      if (selectedCapabilities.includes('VISION') && !m.supportsVision) return false;
      if (selectedCapabilities.includes('REASONING') && !m.isReasoning) return false;
      if (selectedCapabilities.includes('CODE') && !m.isCode) return false;
      if (selectedCapabilities.includes('FAST') && !m.isFast) return false;
      if (selectedCapabilities.includes('LONG_CONTEXT') && !m.isLongContext) return false;
      return true;
    }).length;
  };

  const isFilterActive = selectedProvider !== 'ALL' || selectedCapabilities.length > 0;

  // Final filtered models list (Multi-filter enabled)
  const availableModels = validConfiguredModels.filter((m) => {
    // Filter by local/cloud if specified
    if (filterType === 'LOCAL' && !m.isLocal) return false;
    if (filterType === 'CLOUD' && m.isLocal) return false;

    // Filter by specific provider / API key
    if (selectedProvider !== 'ALL') {
      const pName = m.providerName || m.providerId;
      if (pName !== selectedProvider) return false;
    }

    // Filter by multiple special function / capability tags simultaneously
    if (selectedCapabilities.includes('FREE') && !m.isFree) return false;
    if (selectedCapabilities.includes('VISION') && !m.supportsVision) return false;
    if (selectedCapabilities.includes('REASONING') && !m.isReasoning) return false;
    if (selectedCapabilities.includes('CODE') && !m.isCode) return false;
    if (selectedCapabilities.includes('FAST') && !m.isFast) return false;
    if (selectedCapabilities.includes('LONG_CONTEXT') && !m.isLongContext) return false;

    // Search query
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.displayName.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        (m.providerName && m.providerName.toLowerCase().includes(q)) ||
        m.providerId.toLowerCase().includes(q) ||
        (m.description && m.description.toLowerCase().includes(q)) ||
        (m.tags && m.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }
    return true;
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-white dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-800 rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-[#0d0d0d] dark:text-[#ececec] cursor-default"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e5e5e5] dark:border-neutral-800 flex items-center justify-between bg-[#fafafa] dark:bg-[#1c1c1c]">
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
              <span>Select Model</span>
              <span 
                className="text-xs px-2.5 py-0.5 rounded-full font-bold border"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                  borderColor: 'var(--accent-soft-border)'
                }}
              >
                {availableModels.length} models
              </span>
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Only showing models with active, verified API Keys and offline local engines configured in Settings.
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-neutral-200/70 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Ribbons */}
        <div className="p-4 border-b border-[#e5e5e5] dark:border-neutral-800 bg-[#fafafa] dark:bg-[#1c1c1c] space-y-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search model name, API key, vision, reasoning, free, or ID..."
              className="w-full bg-white dark:bg-[#252525] border border-[#e5e5e5] dark:border-neutral-700 rounded-2xl pl-10 pr-4 py-2 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-400 shadow-sm"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* 1. Provider Badges Ribbon with Mouse Hold & Drag + Arrows */}
          <div className="relative flex items-center group">
            <button
              onClick={handleProvSlideLeft}
              className="absolute left-0 z-10 w-7 h-7 -ml-2 rounded-full bg-white/95 dark:bg-[#252525]/95 border border-neutral-300 dark:border-neutral-700 shadow-md flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:scale-110 transition-all cursor-pointer opacity-80 hover:opacity-100"
              title="Slide badges left"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div
              ref={providerRibbonRef}
              onMouseDown={handleProvMouseDown}
              onMouseLeave={handleProvMouseUp}
              onMouseUp={handleProvMouseUp}
              onMouseMove={handleProvMouseMove}
              onWheel={handleProvWheel}
              className={`flex items-center gap-1.5 overflow-x-auto px-4 py-1 scroll-smooth scrollbar-none text-xs w-full select-none ${
                provMouseDown ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <button
                onClick={() => {
                  if (!provDragMoved) setSelectedProvider('ALL');
                }}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap border shrink-0 ${
                  selectedProvider === 'ALL'
                    ? 'shadow-sm'
                    : 'bg-white dark:bg-[#252525] text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
                style={selectedProvider === 'ALL' ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)', borderColor: 'var(--accent-primary)' } : undefined}
              >
                All Configured ({validConfiguredModels.length})
              </button>

              {distinctProviders.map((provName) => {
                const totalCount = validConfiguredModels.filter(
                  (m) => (m.providerName || m.providerId) === provName
                ).length;
                const matchCount = getProviderMatchingCount(provName);
                const isSelected = selectedProvider === provName;
                const hasNoMatch = matchCount === 0 && selectedCapabilities.length > 0;

                return (
                  <button
                    key={provName}
                    onClick={() => {
                      if (!provDragMoved) setSelectedProvider(provName);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap border flex items-center gap-1.5 shrink-0 shadow-2xs ${
                      isSelected
                        ? 'shadow-sm'
                        : hasNoMatch
                        ? 'bg-neutral-50 dark:bg-neutral-900 text-neutral-400 dark:text-neutral-600 border-neutral-200 dark:border-neutral-800 opacity-60'
                        : 'bg-white dark:bg-[#252525] text-neutral-800 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                    style={isSelected ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)', borderColor: 'var(--accent-primary)' } : undefined}
                    title={`${provName}: ${matchCount} matching models`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isSelected ? 'bg-white' : hasNoMatch ? 'bg-neutral-300 dark:bg-neutral-700' : ''
                      }`}
                      style={!isSelected && !hasNoMatch ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                    />
                    <span>{provName}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        isSelected
                          ? 'opacity-90 bg-black/20 text-white'
                          : hasNoMatch
                          ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      {selectedCapabilities.length === 0 ? totalCount : `${matchCount}/${totalCount}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleProvSlideRight}
              className="absolute right-0 z-10 w-7 h-7 -mr-2 rounded-full bg-white/95 dark:bg-[#252525]/95 border border-neutral-300 dark:border-neutral-700 shadow-md flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:scale-110 transition-all cursor-pointer opacity-80 hover:opacity-100"
              title="Slide badges right"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* 2. Features Ribbon with Mouse Hold & Drag + Multi-Select Filter */}
          <div className="relative flex items-center group">
            <button
              onClick={handleFeatSlideLeft}
              className="absolute left-0 z-10 w-6 h-6 -ml-2 rounded-full bg-white/95 dark:bg-[#252525]/95 border border-neutral-300 dark:border-neutral-700 shadow-md flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:scale-110 transition-all cursor-pointer opacity-80 hover:opacity-100"
              title="Slide features left"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div
              ref={featuresRibbonRef}
              onMouseDown={handleFeatMouseDown}
              onMouseLeave={handleFeatMouseUp}
              onMouseUp={handleFeatMouseUp}
              onMouseMove={handleFeatMouseMove}
              onWheel={handleFeatWheel}
              className={`flex items-center gap-1.5 overflow-x-auto px-4 py-0.5 scroll-smooth scrollbar-none text-[11px] w-full select-none ${
                featMouseDown ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mr-1 shrink-0 flex items-center gap-1">
                <Filter className="w-3 h-3 text-neutral-400 dark:text-neutral-500" />
                <span>Features:</span>
              </span>

              {/* All Features Button */}
              <button
                onClick={() => {
                  if (!featDragMoved) setSelectedCapabilities([]);
                }}
                className={`px-2.5 py-1 rounded-full font-medium transition-all cursor-pointer whitespace-nowrap border shrink-0 ${
                  selectedCapabilities.length === 0
                    ? 'shadow-2xs'
                    : 'bg-white dark:bg-[#252525] text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                }`}
                style={selectedCapabilities.length === 0 ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)', borderColor: 'var(--accent-primary)' } : undefined}
              >
                All Features
              </button>

              {/* Dynamic Multi-Select Capability Chips */}
              {CAPABILITY_ITEMS.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedCapabilities.includes(item.id);
                const count =
                  item.id === 'FREE'
                    ? capabilityCounts.free
                    : item.id === 'VISION'
                    ? capabilityCounts.vision
                    : item.id === 'REASONING'
                    ? capabilityCounts.reasoning
                    : item.id === 'CODE'
                    ? capabilityCounts.code
                    : item.id === 'FAST'
                    ? capabilityCounts.fast
                    : capabilityCounts.longContext;
                const isDisabled = count === 0 && selectedProvider !== 'ALL';

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (!featDragMoved) toggleCapability(item.id);
                    }}
                    disabled={isDisabled}
                    className={`px-2.5 py-1 rounded-full font-semibold transition-all cursor-pointer whitespace-nowrap border flex items-center gap-1.5 shrink-0 ${
                      isSelected
                        ? item.activeColor
                        : isDisabled
                        ? 'bg-neutral-100 dark:bg-neutral-900 text-neutral-400 dark:text-neutral-600 border-neutral-200 dark:border-neutral-800 opacity-50 cursor-not-allowed'
                        : item.baseColor
                    }`}
                    title={item.desc}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{item.label}</span>
                    {isSelected && <Check className="w-3 h-3 text-white stroke-[2.5]" />}
                    <span className="text-[10px] opacity-80 font-mono">({count})</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleFeatSlideRight}
              className="absolute right-0 z-10 w-6 h-6 -mr-2 rounded-full bg-white/95 dark:bg-[#252525]/95 border border-neutral-300 dark:border-neutral-700 shadow-md flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:scale-110 transition-all cursor-pointer opacity-80 hover:opacity-100"
              title="Slide features right"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 3. MULTI-ACTIVE FILTERS INDICATOR BANNER */}
          {isFilterActive && (
            <div 
              className="flex items-center justify-between p-2.5 rounded-2xl border text-xs shadow-2xs animate-in fade-in"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-soft-border)',
                color: 'var(--accent-text)'
              }}
            >
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                <span className="font-bold flex items-center gap-1 shrink-0 mr-1" style={{ color: 'var(--accent-text)' }}>
                  <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                  <span>Active Filters:</span>
                </span>

                {selectedProvider !== 'ALL' && (
                  <span 
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[10px] truncate max-w-[160px] shadow-2xs"
                    style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                  >
                    <span>{selectedProvider}</span>
                    <button
                      onClick={() => setSelectedProvider('ALL')}
                      className="cursor-pointer transition-colors ml-0.5 opacity-80 hover:opacity-100"
                      title="Remove provider filter"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {selectedCapabilities.map((capId) => {
                  const item = CAPABILITY_ITEMS.find((i) => i.id === capId);
                  if (!item) return null;
                  const Icon = item.icon;
                  return (
                    <span
                      key={capId}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-[#202020] text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700 font-semibold text-[10px] shadow-2xs"
                    >
                      <Icon className="w-2.5 h-2.5" />
                      <span>{item.label}</span>
                      <button
                        onClick={() => toggleCapability(capId)}
                        className="text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer transition-colors ml-0.5"
                        title={`Remove ${item.label} filter`}
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  );
                })}

                {search && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-[#202020] text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700 font-mono text-[10px] shadow-2xs">
                    <span>&quot;{search}&quot;</span>
                    <button
                      onClick={() => setSearch('')}
                      className="text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer transition-colors ml-0.5"
                      title="Clear search filter"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
              </div>

              <button
                onClick={() => {
                  setSearch('');
                  setSelectedProvider('ALL');
                  setSelectedCapabilities([]);
                }}
                className="px-2.5 py-1 rounded-full bg-white dark:bg-[#202020] hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 text-[10px] font-bold border border-neutral-200 dark:border-neutral-700 cursor-pointer transition-colors shrink-0 ml-2 shadow-2xs"
              >
                Clear All
              </button>
            </div>
          )}

          {/* Sub-Filters & Type Toggle */}
          <div className="flex items-center justify-between text-xs pt-1">
            <div className="flex gap-1.5">
              {(['ALL', 'LOCAL', 'CLOUD'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium transition-colors cursor-pointer border ${
                    filterType === type
                      ? 'shadow-sm'
                      : 'bg-white dark:bg-[#252525] text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                  }`}
                  style={filterType === type ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)', borderColor: 'var(--accent-primary)' } : undefined}
                >
                  {type === 'ALL' ? 'All Types' : type === 'LOCAL' ? 'Local GGUF' : 'Cloud API'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {(selectedProvider !== 'ALL' || selectedCapabilities.length > 0 || search) && (
                <button
                  onClick={() => {
                    setSelectedProvider('ALL');
                    setSelectedCapabilities([]);
                    setSearch('');
                  }}
                  className="text-[11px] hover:underline font-semibold cursor-pointer"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Reset filters
                </button>
              )}
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                Showing {availableModels.length} of {validConfiguredModels.length} models
              </span>
            </div>
          </div>
        </div>

        {/* Available Models List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {availableModels.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mx-auto text-neutral-400">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-neutral-800">
                  No matching models for current filters
                </h4>
                <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                  {isFilterActive
                    ? `No models found matching your active filter criteria (${[
                        selectedProvider !== 'ALL' ? selectedProvider : null,
                        ...selectedCapabilities.map((c) => CAPABILITY_ITEMS.find((i) => i.id === c)?.label)
                      ]
                        .filter(Boolean)
                        .join(' + ')}). Try removing a filter chip above.`
                    : 'Try clearing the search query or configure additional API keys in Settings.'}
                </p>
              </div>
              {onOpenModelsLibrary && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenModelsLibrary();
                  }}
                  className="px-4 py-2 rounded-xl bg-black text-white hover:bg-neutral-800 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
                >
                  <span>Open Models Library</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <>
              {validConfiguredModels.filter((m) => !m.isAuto && !m.isLocal).length === 0 && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <span className="text-lg">🔑</span>
                    <div>
                      <div className="font-bold text-neutral-900 dark:text-white text-xs">
                        Bring Your Own Key (BYOK) — No Cloud Models Configured
                      </div>
                      <div className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5 leading-relaxed">
                        Add your personal API key (Google Gemini, Groq, OpenRouter, Mistral, etc.) in Settings to fetch and unlock cloud models for your account.
                      </div>
                    </div>
                  </div>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSettings();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 font-semibold text-xs transition-colors shrink-0 shadow-sm cursor-pointer"
                    >
                      Open Settings
                    </button>
                  )}
                </div>
              )}

              {availableModels.map((model) => {
              const isSelected = model.id === activeModelId;
              const isAuto = model.id === 'auto-agent' || model.isAuto;
              const provLabel = model.providerName || model.providerId;

              return (
                <div
                  key={model.id}
                  onClick={() => {
                    onSelectModel(model.id);
                    onClose();
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 select-none ${
                    isSelected
                      ? isAuto
                        ? 'border-indigo-600 bg-gradient-to-r from-blue-50/80 via-indigo-50/70 to-purple-50/60 dark:from-blue-950/60 dark:via-indigo-950/50 dark:to-purple-950/40 shadow-sm ring-2 ring-indigo-500/30'
                        : 'shadow-sm ring-1 ring-current'
                      : isAuto
                      ? 'border-indigo-200 dark:border-indigo-800/80 bg-gradient-to-r from-blue-50/40 via-indigo-50/30 to-purple-50/20 dark:from-blue-950/30 dark:via-indigo-950/20 hover:border-indigo-400 dark:hover:border-indigo-700 hover:bg-blue-50/50'
                      : isFilterActive
                      ? 'border-neutral-300 dark:border-neutral-700 bg-neutral-50/40 dark:bg-[#202020]'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#202020] hover:border-neutral-400 dark:hover:border-neutral-700 hover:bg-[#fafafa] dark:hover:bg-[#262626]'
                  }`}
                  style={isSelected && !isAuto ? { borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-soft)' } : undefined}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                        isAuto
                          ? 'bg-gradient-to-br from-amber-500 via-indigo-600 to-blue-600 text-white shadow-xs'
                          : model.isLocal
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                      }`}
                    >
                      {isAuto ? (
                        <Zap className="w-4 h-4 fill-amber-300 text-amber-200" />
                      ) : model.isLocal ? (
                        <HardDrive className="w-4 h-4" />
                      ) : (
                        <Cloud className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm text-neutral-900 dark:text-white truncate">
                          {model.displayName || model.name}
                        </span>

                        {isAuto ? (
                          <>
                            <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-indigo-600 text-white text-[10px] font-bold shadow-2xs flex items-center gap-1">
                              <Zap className="w-2.5 h-2.5 fill-amber-300" />
                              <span>Auto Dispatch</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200 dark:border-emerald-800 flex items-center gap-1 shadow-2xs">
                              <Globe className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Live Web Benchmark</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold border border-indigo-200 dark:border-indigo-800 flex items-center gap-1 shadow-2xs">
                              <Brain className="w-2.5 h-2.5 text-indigo-600" />
                              <span>Cross-Model Memory</span>
                            </span>
                          </>
                        ) : (
                          <>
                            {/* Distinctive API Key / Provider Name Badge */}
                            <span 
                              className="px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 shadow-2xs"
                              style={{
                                backgroundColor: 'var(--accent-soft)',
                                color: 'var(--accent-text)',
                                borderColor: 'var(--accent-soft-border)'
                              }}
                            >
                              <Sparkles className="w-2.5 h-2.5" style={{ color: 'var(--accent-primary)' }} />
                              <span>{provLabel}</span>
                            </span>

                            {/* Monospace API ID */}
                            <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.2 rounded border border-neutral-200 dark:border-neutral-700">
                              {model.id}
                            </span>
                          </>
                        )}

                        {/* MATCHES FILTERS BADGE */}
                        {isFilterActive && (
                          <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-bold shadow-xs flex items-center gap-1">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                            <span>Matched</span>
                          </span>
                        )}

                        {/* FREE MODEL BADGE */}
                        {model.isFree && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 shadow-2xs ${
                              selectedCapabilities.includes('FREE')
                                ? 'bg-emerald-600 text-white border-emerald-600 ring-1 ring-emerald-400'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            }`}
                          >
                            <Gift className="w-2.5 h-2.5" />
                            <span>FREE</span>
                          </span>
                        )}

                        {/* VISION / MULTIMODAL BADGE */}
                        {model.supportsVision && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 shadow-2xs ${
                              selectedCapabilities.includes('VISION')
                                ? 'bg-purple-600 text-white border-purple-600 ring-1 ring-purple-400'
                                : 'bg-purple-50 text-purple-700 border-purple-200'
                            }`}
                          >
                            <Eye className="w-2.5 h-2.5" />
                            <span>Vision</span>
                          </span>
                        )}

                        {/* DEEP REASONING BADGE */}
                        {model.isReasoning && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 shadow-2xs ${
                              selectedCapabilities.includes('REASONING')
                                ? 'bg-indigo-600 text-white border-indigo-600 ring-1 ring-indigo-400'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            <Brain className="w-2.5 h-2.5" />
                            <span>Reasoning</span>
                          </span>
                        )}

                        {/* CODE EXPERT BADGE */}
                        {model.isCode && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 shadow-2xs ${
                              selectedCapabilities.includes('CODE')
                                ? 'bg-amber-600 text-white border-amber-600 ring-1 ring-amber-400'
                                : 'bg-amber-50 text-amber-800 border-amber-300'
                            }`}
                          >
                            <Code2 className="w-2.5 h-2.5" />
                            <span>Code</span>
                          </span>
                        )}

                        {/* FAST BADGE */}
                        {model.isFast && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 shadow-2xs ${
                              selectedCapabilities.includes('FAST')
                                ? 'bg-cyan-600 text-white border-cyan-600 ring-1 ring-cyan-400'
                                : 'bg-cyan-50 text-cyan-800 border-cyan-200'
                            }`}
                          >
                            <Zap className="w-2.5 h-2.5" />
                            <span>Fast</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 text-[11px] text-neutral-500 dark:text-neutral-400 flex-wrap">
                        <span>
                          Context:{' '}
                          <strong className="text-neutral-700 dark:text-neutral-300 font-semibold">
                            {model.contextLength
                              ? model.contextLength >= 1000000
                                ? `${(model.contextLength / 1000000).toFixed(1)}M tokens`
                                : `${(model.contextLength / 1024).toFixed(0)}k tokens`
                              : 'Standard'}
                          </strong>
                        </span>
                        {model.parameters && (
                          <>
                            <span>•</span>
                            <span className="font-medium text-neutral-600 dark:text-neutral-300">{model.parameters}</span>
                          </>
                        )}
                        {model.description && (
                          <>
                            <span>•</span>
                            <span className="truncate max-w-sm text-neutral-600 dark:text-neutral-300">
                              {model.description}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    {isSelected ? (
                      <div 
                        className="px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-sm"
                        style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>{isAuto ? 'Active (Auto)' : 'Active'}</span>
                      </div>
                    ) : (
                      <span className="text-xs font-semibold text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white">
                        Select
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

        {/* Footer with Models Library link */}
        <div className="px-6 py-4 border-t border-[#e5e5e5] dark:border-neutral-800 bg-[#fafafa] dark:bg-[#1c1c1c] flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
          <span>Need more models? Download GGUFs or configure additional API keys in Settings.</span>

          {onOpenModelsLibrary && (
            <button
              onClick={() => {
                onClose();
                onOpenModelsLibrary();
              }}
              className="text-xs font-semibold hover:underline cursor-pointer flex items-center gap-1"
              style={{ color: 'var(--accent-primary)' }}
            >
              <span>Models Library</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
