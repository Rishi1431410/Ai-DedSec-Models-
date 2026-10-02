'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ChevronDown,
  Brain,
  SlidersHorizontal,
  Cpu,
  Settings,
  SquarePen,
  PanelLeftClose,
  PanelLeft,
  HardDrive,
  MessageSquare,
  Swords,
  Bot,
  GitMerge,
  Check,
  Zap,
  Search,
  ArrowLeftRight,
  X,
  Shield,
  LogOut,
  Globe,
  Wifi,
  WifiOff,
  RefreshCw,
  Download,
  Home,
  Monitor,
  Apple,
  Smartphone,
  ExternalLink,
  Cloud
} from 'lucide-react';
import { SecurityScopeLevel, SystemMode, ModelRecord, UserPublicProfile } from '@/lib/types';
import { DedsecBrand } from '../ui/DedsecBrand';

export function isUsableBattleModel(m: ModelRecord): boolean {
  if (m.isAvailable === false) return false;
  const id = (m.id || '').toLowerCase();
  const name = (m.displayName || m.name || '').toLowerCase();

  const nonChatKeywords = [
    'embedding',
    'image',
    'video',
    'tts',
    'audio',
    'transcribe',
    'translate',
    'robotics',
    'veo',
    'lyria',
    'imagen',
    'dall-e',
    'whisper'
  ];

  for (const kw of nonChatKeywords) {
    if (id.includes(kw) || name.includes(kw)) {
      return false;
    }
  }

  if ((m as any).type === 'embedding' || (m as any).type === 'image' || (m as any).type === 'audio') return false;
  const tags = (m.tags || []).map((t) => t.toLowerCase());
  if (tags.includes('embedding') || tags.includes('audio') || tags.includes('image-generation')) {
    return false;
  }

  return true;
}

interface TopBarProps {
  systemMode: SystemMode;
  onChangeSystemMode: (mode: SystemMode) => void;
  // Models list & battle selection
  models?: ModelRecord[];
  battleModelAId?: string;
  battleModelBId?: string;
  onSelectBattleModelA?: (id: string) => void;
  onSelectBattleModelB?: (id: string) => void;
  activeModelDisplayName?: string;
  onOpenModelSelector?: () => void;
  // Local only & security
  isLocalOnly: boolean;
  onToggleLocalOnly: () => void;
  securityScope: SecurityScopeLevel;
  contextUsedTokens: number;
  contextLimit: number;
  onOpenSettings: () => void;
  onOpenHardwareDrawer: () => void;
  onOpenCommandPalette: () => void;
  onOpenMemoryLedger?: () => void;
  onOpenParameterControls?: () => void;
  onNewConversation?: () => void;
  onOpenModelsLibrary?: () => void;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  ollamaOnline?: boolean;
  currentUser?: UserPublicProfile | null;
  onOpenAdminDashboard?: () => void;
  onOpenHostingManager?: () => void;
  onLogout?: () => void;
  onGoToLanding?: () => void;
  onOpenUpdates?: () => void;
}

const SYSTEM_MODES = [
  {
    id: 'single' as SystemMode,
    name: 'Single Model Chat',
    shortLabel: 'Single Chat',
    badge: 'Default',
    tagline: 'Standard 1-on-1 model chat',
    description: 'Direct conversational chat with your chosen model or Auto-Router.',
    icon: MessageSquare,
    accentText: 'text-blue-600 dark:text-blue-400',
    accentBorder: 'border-blue-200 dark:border-blue-800',
    accentBg: 'bg-blue-50/80 dark:bg-blue-950/30'
  },
  {
    id: 'battle' as SystemMode,
    name: 'Battle Mode (Box Fight)',
    shortLabel: 'Battle Mode',
    badge: 'Box Fight',
    tagline: 'Dual side-by-side shootout',
    description: 'Runs two different models concurrently on the same prompt to compare outputs in a boxing ring fight arena.',
    icon: Swords,
    accentText: 'text-amber-600 dark:text-amber-400',
    accentBorder: 'border-amber-200 dark:border-amber-800',
    accentBg: 'bg-amber-50/80 dark:bg-amber-950/30'
  },
  {
    id: 'agent' as SystemMode,
    name: 'Agent Mode',
    shortLabel: 'Agent Mode',
    badge: 'Autonomous',
    tagline: 'Complex problem solving',
    description: 'Built for complex tasks with autonomous multi-step reasoning, tool execution, and self-annealing.',
    icon: Bot,
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentBorder: 'border-emerald-200 dark:border-emerald-800',
    accentBg: 'bg-emerald-50/80 dark:bg-emerald-950/30'
  },
  {
    id: 'coop' as SystemMode,
    name: 'Side-by-Side Co-op',
    shortLabel: 'Co-op Ensemble',
    badge: 'Task Split',
    tagline: 'Expert task division & synthesis',
    description: 'Divides complex prompts into specialized sub-tasks, assigns each to its expert model, and synthesizes one supreme answer.',
    icon: GitMerge,
    accentText: 'text-purple-600 dark:text-purple-400',
    accentBorder: 'border-purple-200 dark:border-purple-800',
    accentBg: 'bg-purple-50/80 dark:bg-purple-950/30'
  }
];

export const TopBar: React.FC<TopBarProps> = ({
  systemMode = 'single',
  onChangeSystemMode,
  models = [],
  battleModelAId,
  battleModelBId,
  onSelectBattleModelA,
  onSelectBattleModelB,
  activeModelDisplayName,
  onOpenModelSelector,
  isLocalOnly = false,
  onToggleLocalOnly,
  securityScope,
  contextUsedTokens = 0,
  contextLimit = 128000,
  onOpenSettings,
  onOpenHardwareDrawer,
  onOpenCommandPalette,
  onOpenMemoryLedger,
  onOpenParameterControls,
  onNewConversation,
  onOpenModelsLibrary,
  isSidebarOpen = true,
  onToggleSidebar,
  ollamaOnline,
  currentUser,
  onOpenAdminDashboard,
  onOpenHostingManager,
  onLogout,
  onGoToLanding,
  onOpenUpdates
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsOnline(window.navigator.onLine);
      const handleOnline = () => setIsOnline(true);
      const handleOffline = () => setIsOnline(false);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, []);

  const [isModeDropdownOpen, setIsModeDropdownOpen] = useState(false);
  const [isBattleDropdownOpen, setIsBattleDropdownOpen] = useState(false);
  const [isDownloadDropdownOpen, setIsDownloadDropdownOpen] = useState(false);
  const [activeFighterSlot, setActiveFighterSlot] = useState<'A' | 'B'>('A');
  const [battleSearch, setBattleSearch] = useState('');
  const [battleProviderFilter, setBattleProviderFilter] = useState<string>('all');
  const topBarContainerRef = useRef<HTMLDivElement>(null);

  const activeModeConfig = SYSTEM_MODES.find((m) => m.id === systemMode) || SYSTEM_MODES[0];
  const ActiveIcon = activeModeConfig.icon;

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (topBarContainerRef.current && !topBarContainerRef.current.contains(e.target as Node)) {
        setIsModeDropdownOpen(false);
        setIsBattleDropdownOpen(false);
        setIsDownloadDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDownloadClick = (platform: 'windows' | 'mac' | 'android', filename: string) => {
    setIsDownloadDropdownOpen(false);
    const a = document.createElement('a');
    a.href = `/api/download?platform=${platform}`;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const usableBattleModels = useMemo(() => {
    return models.filter(isUsableBattleModel);
  }, [models]);

  const availableProviders = useMemo(() => {
    const provs = new Set<string>();
    usableBattleModels.forEach((m) => {
      const p = m.providerName || (m.isLocal ? 'Local GGUF' : 'Cloud');
      provs.add(p);
    });
    return Array.from(provs);
  }, [usableBattleModels]);

  const filteredBattleModels = useMemo(() => {
    return usableBattleModels.filter((m) => {
      if (battleProviderFilter !== 'all') {
        const p = m.providerName || (m.isLocal ? 'Local GGUF' : 'Cloud');
        if (p !== battleProviderFilter) return false;
      }
      if (battleSearch.trim()) {
        const q = battleSearch.toLowerCase();
        const matchesName = (m.displayName || m.name || '').toLowerCase().includes(q);
        const matchesId = m.id.toLowerCase().includes(q);
        const matchesProvider = (m.providerName || '').toLowerCase().includes(q);
        return matchesName || matchesId || matchesProvider;
      }
      return true;
    });
  }, [usableBattleModels, battleProviderFilter, battleSearch]);

  const foundModelA = usableBattleModels.find(
    (m) =>
      m.id === battleModelAId ||
      m.name === battleModelAId ||
      m.displayName?.toLowerCase() === battleModelAId?.toLowerCase()
  ) || models.find(
    (m) =>
      m.id === battleModelAId ||
      m.name === battleModelAId ||
      m.displayName?.toLowerCase() === battleModelAId?.toLowerCase()
  );

  const foundModelB = usableBattleModels.find(
    (m) =>
      m.id === battleModelBId ||
      m.name === battleModelBId ||
      m.displayName?.toLowerCase() === battleModelBId?.toLowerCase()
  ) || models.find(
    (m) =>
      m.id === battleModelBId ||
      m.name === battleModelBId ||
      m.displayName?.toLowerCase() === battleModelBId?.toLowerCase()
  );

  const modelAName =
    foundModelA?.displayName ||
    foundModelA?.name ||
    battleModelAId ||
    usableBattleModels[0]?.displayName ||
    usableBattleModels[0]?.name ||
    'Select Fighter A';

  const modelBName =
    foundModelB?.displayName ||
    foundModelB?.name ||
    battleModelBId ||
    usableBattleModels[1]?.displayName ||
    usableBattleModels[1]?.name ||
    'Select Fighter B';

  const handleSwapFighters = () => {
    const currentA = battleModelAId || usableBattleModels[0]?.id;
    const currentB = battleModelBId || usableBattleModels[1]?.id;
    if (currentA && currentB) {
      onSelectBattleModelA?.(currentB);
      onSelectBattleModelB?.(currentA);
    }
  };

  return (
    <header className="h-14 border-b border-[#e5e5e5] dark:border-neutral-800 bg-white dark:bg-[#181818] px-3 sm:px-4 flex items-center justify-between z-20 select-none transition-colors">
      {/* Left: Sidebar Toggle, Workspace Title, Mode Selector & Contextual Model Pickers */}
      <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap" ref={topBarContainerRef}>
        {onToggleSidebar && (
          <button
            id="btn-toggle-sidebar"
            onClick={onToggleSidebar}
            className="p-2 rounded-xl text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            title={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          >
            {isSidebarOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeft className="w-4 h-4" />
            )}
          </button>
        )}

        {/* Clean Workspace Title & Official Video Logo */}
        <div className="flex items-center gap-2 px-1 text-sm font-bold text-neutral-900 dark:text-white select-none">
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-black flex items-center justify-center shrink-0 shadow-xs group hover:scale-105 transition-transform">
            <video
              src="/logo.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover pointer-events-none"
            />
          </div>
          <DedsecBrand size="sm" />
        </div>

        {/* 1. Prominent Mode Selector Dropdown */}
        <div className="relative">
          <button
            id="btn-topbar-mode-selector"
            onClick={() => {
              setIsModeDropdownOpen((prev) => !prev);
              setIsBattleDropdownOpen(false);
            }}
            style={
              systemMode === 'single'
                ? {
                    borderColor: 'var(--accent-soft-border)',
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-text)'
                  }
                : undefined
            }
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer shadow-2xs hover:shadow-xs select-none ${
              systemMode === 'single'
                ? ''
                : `${activeModeConfig.accentBg} ${activeModeConfig.accentBorder} ${activeModeConfig.accentText}`
            }`}
            title="Switch Workspace System Mode"
          >
            <ActiveIcon
              className="w-3.5 h-3.5 shrink-0"
              style={systemMode === 'single' ? { color: 'var(--accent-primary)' } : undefined}
            />
            <span className="font-bold">{activeModeConfig.shortLabel}</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-white/70 dark:bg-black/40 border border-current/20 font-medium">
              {activeModeConfig.badge}
            </span>
            <ChevronDown className={`w-3 h-3 transition-transform ${isModeDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Mode Dropdown Popover */}
          {isModeDropdownOpen && (
            <div className="absolute left-0 mt-2 w-80 rounded-2xl bg-white dark:bg-[#1f1f23] border border-neutral-200 dark:border-neutral-800 shadow-2xl p-2 z-50 animate-in fade-in duration-150">
              <div className="px-3 py-2 border-b border-neutral-100 dark:border-neutral-800/80 mb-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
                  Select Workspace Mode
                </div>
                <div className="text-xs text-neutral-600 dark:text-neutral-300">
                  Choose how models execute your requests
                </div>
              </div>

              <div className="space-y-1">
                {SYSTEM_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const isSelected = systemMode === mode.id;

                  return (
                    <button
                      key={mode.id}
                      onClick={() => {
                        onChangeSystemMode(mode.id);
                        setIsModeDropdownOpen(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl transition-all cursor-pointer flex items-start gap-3 border ${
                        isSelected
                          ? `${mode.accentBg} ${mode.accentBorder} shadow-2xs`
                          : 'border-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                      }`}
                    >
                      <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${isSelected ? 'bg-white dark:bg-neutral-900 shadow-xs' : 'bg-neutral-100 dark:bg-neutral-800'}`}>
                        <Icon className={`w-4 h-4 ${isSelected ? mode.accentText : 'text-neutral-500 dark:text-neutral-400'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-semibold ${isSelected ? mode.accentText : 'text-neutral-900 dark:text-white'}`}>
                            {mode.name}
                          </span>
                          {isSelected && <Check className={`w-3.5 h-3.5 ${mode.accentText}`} />}
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-tight mt-0.5">
                          {mode.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 2. Contextual Controls Beside Mode Selector: */}
        {/* Show Active Model selector for Single, Agent, and Co-op modes */}
        {systemMode !== 'battle' && onOpenModelSelector && (
          <button
            id="btn-topbar-model-selector"
            onClick={onOpenModelSelector}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-neutral-100/90 dark:bg-neutral-800 hover:bg-neutral-200/90 dark:hover:bg-neutral-700/80 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 transition-all cursor-pointer shadow-2xs"
            title={
              systemMode === 'agent'
                ? 'Choose driving model for Autonomous Agent (or Auto Routing)'
                : systemMode === 'coop'
                ? 'Choose model for Co-op Mode (or Auto Routing)'
                : 'Choose active model'
            }
          >
            <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
            <span className="font-semibold max-w-[150px] sm:max-w-[200px] truncate">
              {activeModelDisplayName || 'Auto (Intelligent Routing)'}
            </span>
            <ChevronDown className="w-3 h-3 text-neutral-400 shrink-0" />
          </button>
        )}

        {/* If Battle Mode: show ONE unified Battle Model Selector */}
        {systemMode === 'battle' && (
          <div className="relative">
            <button
              id="btn-battle-model-selector"
              onClick={() => {
                setIsBattleDropdownOpen((prev) => !prev);
                setIsModeDropdownOpen(false);
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer shadow-2xs ${
                isBattleDropdownOpen
                  ? 'bg-amber-100/90 dark:bg-amber-900/60 border-amber-400 text-amber-900 dark:text-amber-100'
                  : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/80 hover:bg-amber-100/60 dark:hover:bg-amber-900/40 text-neutral-800 dark:text-neutral-200'
              }`}
              title="Configure Battle Mode Fighters"
            >
              <div className="flex items-center gap-1 text-blue-700 dark:text-blue-300 font-bold">
                <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                <span className="max-w-[75px] sm:max-w-[110px] truncate">{modelAName}</span>
              </div>

              <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 font-mono px-1 py-0.2 rounded bg-white/80 dark:bg-black/40 border border-amber-200/80 dark:border-amber-800/80">
                VS
              </span>

              <div className="flex items-center gap-1 text-rose-700 dark:text-rose-300 font-bold">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span className="max-w-[75px] sm:max-w-[110px] truncate">{modelBName}</span>
              </div>

              <ChevronDown className={`w-3 h-3 text-neutral-400 transition-transform ${isBattleDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isBattleDropdownOpen && (
              <div className="absolute left-0 mt-2 w-88 sm:w-[410px] rounded-2xl bg-white dark:bg-[#1f1f23] border border-neutral-200 dark:border-neutral-800 shadow-2xl p-3 z-50 animate-in fade-in duration-150">
                {/* Header with Slot Selector Tabs & Swap */}
                <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100 dark:border-neutral-800 gap-1.5">
                  <button
                    onClick={() => setActiveFighterSlot('A')}
                    className={`flex-1 p-2 rounded-xl text-left border transition-all cursor-pointer ${
                      activeFighterSlot === 'A'
                        ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-400 shadow-2xs ring-1 ring-blue-400/40'
                        : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700/60 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 font-mono">
                        🔵 Fighter A
                      </span>
                      {activeFighterSlot === 'A' && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-blue-600 text-white font-mono">
                          Selecting
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-neutral-900 dark:text-white truncate mt-0.5">
                      {modelAName}
                    </div>
                  </button>

                  {/* Quick Swap Button */}
                  <button
                    onClick={handleSwapFighters}
                    className="p-2 rounded-xl bg-amber-100/80 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-900 border border-amber-300 dark:border-amber-700/80 text-amber-700 dark:text-amber-300 transition-colors cursor-pointer shrink-0 shadow-2xs"
                    title="Swap Fighter A and Fighter B"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setActiveFighterSlot('B')}
                    className={`flex-1 p-2 rounded-xl text-left border transition-all cursor-pointer ${
                      activeFighterSlot === 'B'
                        ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 shadow-2xs ring-1 ring-rose-400/40'
                        : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700/60 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 font-mono">
                        🔴 Fighter B
                      </span>
                      {activeFighterSlot === 'B' && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-600 text-white font-mono">
                          Selecting
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-neutral-900 dark:text-white truncate mt-0.5">
                      {modelBName}
                    </div>
                  </button>
                </div>

                {/* Search Bar */}
                <div className="relative my-2.5">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-neutral-400 pointer-events-none" />
                  <input
                    type="text"
                    value={battleSearch}
                    onChange={(e) => setBattleSearch(e.target.value)}
                    placeholder={`Assign to ${activeFighterSlot === 'A' ? 'Blue Corner' : 'Red Corner'}...`}
                    className={`w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none focus:ring-1 ${
                      activeFighterSlot === 'A'
                        ? 'border-blue-200 dark:border-blue-800 focus:ring-blue-500'
                        : 'border-rose-200 dark:border-rose-800 focus:ring-rose-500'
                    }`}
                    autoFocus
                  />
                  {battleSearch && (
                    <button
                      onClick={() => setBattleSearch('')}
                      className="absolute right-2 top-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Provider Filter Chips */}
                {availableProviders.length > 1 && (
                  <div className="flex items-center gap-1 overflow-x-auto pb-1.5 mb-1 scrollbar-none text-[10px]">
                    <button
                      onClick={() => setBattleProviderFilter('all')}
                      className={`px-2 py-0.5 rounded-md whitespace-nowrap cursor-pointer transition-colors font-medium ${
                        battleProviderFilter === 'all'
                          ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                      }`}
                    >
                      All ({usableBattleModels.length})
                    </button>
                    {availableProviders.map((prov) => (
                      <button
                        key={prov}
                        onClick={() => setBattleProviderFilter(prov)}
                        className={`px-2 py-0.5 rounded-md whitespace-nowrap cursor-pointer transition-colors font-medium ${
                          battleProviderFilter === prov
                            ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                        }`}
                      >
                        {prov}
                      </button>
                    ))}
                  </div>
                )}

                {/* Usable Models List */}
                <div className="space-y-1 max-h-60 overflow-y-auto pr-0.5">
                  {filteredBattleModels.length === 0 ? (
                    <div className="py-6 text-center text-xs text-neutral-400">
                      No usable models match "{battleSearch}"
                    </div>
                  ) : (
                    filteredBattleModels.map((m) => {
                      const isFighterA = battleModelAId === m.id;
                      const isFighterB = battleModelBId === m.id;
                      const isCurrentlyActiveSlot =
                        (activeFighterSlot === 'A' && isFighterA) ||
                        (activeFighterSlot === 'B' && isFighterB);

                      return (
                        <button
                          key={m.id}
                          onClick={() => {
                            if (activeFighterSlot === 'A') {
                              onSelectBattleModelA?.(m.id);
                              setActiveFighterSlot('B');
                            } else {
                              onSelectBattleModelB?.(m.id);
                              setIsBattleDropdownOpen(false);
                            }
                          }}
                          className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between cursor-pointer transition-all border ${
                            isCurrentlyActiveSlot
                              ? activeFighterSlot === 'A'
                                ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-400 text-blue-900 dark:text-blue-100 shadow-2xs font-semibold'
                                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-900 dark:text-rose-100 shadow-2xs font-semibold'
                              : 'border-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800/60 text-neutral-800 dark:text-neutral-200'
                          }`}
                        >
                          <div className="flex-1 min-w-0 pr-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold truncate">
                                {m.displayName || m.name}
                              </span>
                              {isFighterA && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800">
                                  🔵 Corner A
                                </span>
                              )}
                              {isFighterB && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold border border-rose-200 dark:border-rose-800">
                                  🔴 Corner B
                                </span>
                              )}
                              {m.isFree && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold">
                                  FREE
                                </span>
                              )}
                              {m.supportsVision && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-medium">
                                  Vision
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-[10px] text-neutral-400">
                              <span className="truncate max-w-[140px]">
                                {m.providerName || (m.isLocal ? 'Local GGUF' : 'Cloud')}
                              </span>
                              {m.contextLength && (
                                <span>· {Math.round(m.contextLength / 1000)}k ctx</span>
                              )}
                            </div>
                          </div>
                          {isCurrentlyActiveSlot ? (
                            <div
                              className={`w-5 h-5 rounded-full text-white flex items-center justify-center shrink-0 shadow-xs ${
                                activeFighterSlot === 'A' ? 'bg-blue-600' : 'bg-rose-600'
                              }`}
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Online & Ready" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* If Agent Mode: show Agent Indicator */}
        {systemMode === 'agent' && (
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300 font-semibold shadow-2xs">
            <Bot className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Autonomous Tool Execution Active</span>
          </div>
        )}

        {/* If Co-op Mode: show Co-op Indicator */}
        {systemMode === 'coop' && (
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-700 dark:text-purple-300 font-semibold shadow-2xs">
            <GitMerge className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
            <span>Task Decomposition & Synthesis Active</span>
          </div>
        )}
      </div>

      {/* Right: Quick Actions & Drawers */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        {/* New Session Quick Button */}
        {onNewConversation && (
          <button
            id="btn-top-new-chat"
            onClick={onNewConversation}
            className="p-2 rounded-xl text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            title="New Chat (Ctrl+N)"
          >
            <SquarePen className="w-4 h-4" />
          </button>
        )}

        {/* Downside Download Dropdown & Landing Page Access */}
        <div className="relative">
          <button
            id="btn-goto-landing"
            onClick={() => setIsDownloadDropdownOpen((prev) => !prev)}
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              isDownloadDropdownOpen
                ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
            title="Download Sovereign Client (Windows, macOS, Android)"
            aria-expanded={isDownloadDropdownOpen}
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Downside Dropdown UI */}
          {isDownloadDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-88 bg-white dark:bg-[#0c0e12] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl dark:shadow-cyan-950/40 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-neutral-100 dark:border-neutral-800/80">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/60 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                    <Download className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                      Download DedSec AI
                    </h4>
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      Sovereign offline-first clients
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsDownloadDropdownOpen(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Download Links List */}
              {/* Download Links List */}
              <div className="space-y-2">
                {/* Windows */}
                <button
                  type="button"
                  onClick={() => handleDownloadClick('windows', 'DedSec-AI-Setup-1.0.0.exe')}
                  className="w-full group flex items-center justify-between p-2.5 rounded-xl bg-neutral-50/80 dark:bg-neutral-900/60 hover:bg-cyan-500/10 dark:hover:bg-cyan-500/10 border border-neutral-200/80 dark:border-neutral-800/80 hover:border-cyan-500/30 transition-all cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform">
                      <Monitor className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 flex items-center gap-1.5">
                        <span>Windows</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-200/60 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                          x64
                        </span>
                      </div>
                      <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        Setup Installer (.exe)
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-medium text-cyan-600 dark:text-cyan-400 flex items-center gap-1">
                    <span>.exe</span>
                    <Download className="w-3 h-3 group-hover:translate-y-0.5 transition-transform" />
                  </span>
                </button>

                {/* macOS */}
                <button
                  type="button"
                  onClick={() => handleDownloadClick('mac', 'DedSec-AI-1.0.0.dmg')}
                  className="w-full group flex items-center justify-between p-2.5 rounded-xl bg-neutral-50/80 dark:bg-neutral-900/60 hover:bg-cyan-500/10 dark:hover:bg-cyan-500/10 border border-neutral-200/80 dark:border-neutral-800/80 hover:border-cyan-500/30 transition-all cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-neutral-500/10 border border-neutral-500/20 flex items-center justify-center text-neutral-700 dark:text-neutral-300 group-hover:scale-105 transition-transform">
                      <Apple className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 flex items-center gap-1.5">
                        <span>macOS</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-200/60 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                          Universal
                        </span>
                      </div>
                      <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        Disk Image (.dmg)
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-medium text-cyan-600 dark:text-cyan-400 flex items-center gap-1">
                    <span>.dmg</span>
                    <Download className="w-3 h-3 group-hover:translate-y-0.5 transition-transform" />
                  </span>
                </button>

                {/* Android */}
                <button
                  type="button"
                  onClick={() => handleDownloadClick('android', 'DedSec-AI-Mobile-1.0.0.apk')}
                  className="w-full group flex items-center justify-between p-2.5 rounded-xl bg-neutral-50/80 dark:bg-neutral-900/60 hover:bg-emerald-500/10 dark:hover:bg-emerald-500/10 border border-neutral-200/80 dark:border-neutral-800/80 hover:border-emerald-500/30 transition-all cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-300 flex items-center gap-1.5">
                        <span>Android</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-200/60 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                          Mobile
                        </span>
                      </div>
                      <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        Standalone APK (.apk)
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span>.apk</span>
                    <Download className="w-3 h-3 group-hover:translate-y-0.5 transition-transform" />
                  </span>
                </button>
              </div>

              {/* Bottom Hub link */}
              {onGoToLanding && (
                <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-800/80">
                  <button
                    onClick={() => {
                      setIsDownloadDropdownOpen(false);
                      onGoToLanding();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-[11px] font-medium text-neutral-600 dark:text-neutral-300 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
                  >
                    <span>Visit Global Release Hub & Docs</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Hybrid Connectivity Indicator (Icon-Only) */}
        <div
          id="indicator-hybrid-sync"
          className={`p-2 rounded-xl border flex items-center justify-center transition-all ${
            isLocalOnly || !isOnline
              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
              : 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30'
          }`}
          title={
            isLocalOnly || !isOnline
              ? 'Offline Air-Gapped Mode: 100% Local GGUF models engaged. Zero network traffic.'
              : 'Hybrid Connectivity: Local hardware + Cloud LLMs synced.'
          }
        >
          {isLocalOnly || !isOnline ? (
            <WifiOff className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          ) : (
            <Wifi className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          )}
        </div>

        {/* Models Library Quick Button */}
        {onOpenModelsLibrary && (
          <button
            id="btn-top-models-library"
            onClick={onOpenModelsLibrary}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium transition-colors cursor-pointer"
            title="Open Models Library (GGUF & Hugging Face)"
          >
            <HardDrive className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
            <span className="hidden md:inline">Models</span>
          </button>
        )}

        {/* Memory Ledger Drawer Toggle (Supabase) */}
        {onOpenMemoryLedger && (
          <button
            id="btn-memory-ledger"
            onClick={onOpenMemoryLedger}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium transition-colors cursor-pointer"
            title="Action Ledger & Memory (Supabase)"
          >
            <Brain className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
            <span className="hidden md:inline">Memory</span>
          </button>
        )}

        {/* Llamafile Sampling Tuner Toggle */}
        {onOpenParameterControls && (
          <button
            id="btn-llamafile-tuner"
            onClick={onOpenParameterControls}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium transition-colors cursor-pointer"
            title="Sampling Parameters & Llamafile Tuner"
          >
            <SlidersHorizontal className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
            <span className="hidden md:inline">Tuner</span>
          </button>
        )}

        {/* Hosting Manager Quick Button */}
        {onOpenHostingManager && (
          <button
            id="btn-top-hosting-manager"
            onClick={onOpenHostingManager}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 border border-cyan-500/20 text-xs font-medium transition-colors cursor-pointer"
            title="Hosting & Public Deployment Manager (Lightning AI / OAuth)"
          >
            <Cloud className="w-4 h-4 text-cyan-500" />
            <span className="hidden lg:inline font-mono">Deploy / Host</span>
          </button>
        )}

        {/* Hardware Diagnostics */}
        <button
          id="btn-hardware-telemetry"
          onClick={onOpenHardwareDrawer}
          className="p-2 rounded-xl text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          title="Hardware Telemetry"
        >
          <Cpu className="w-4 h-4" />
        </button>

        {/* Admin Portal Button (Only visible for Admins) */}
        {currentUser?.role === 'admin' && onOpenAdminDashboard && (
          <button
            id="btn-admin-portal"
            onClick={onOpenAdminDashboard}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/40 text-cyan-600 dark:text-cyan-300 text-xs font-mono font-bold transition-all shadow-[0_0_12px_rgba(6,182,212,0.15)] cursor-pointer"
            title="Open DedSec Admin Control Center"
          >
            <Shield className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
            <span className="hidden sm:inline">Admin</span>
          </button>
        )}

        {/* User Profile & Logout */}
        {currentUser && (
          <div className="flex items-center gap-1.5 pl-1.5 border-l border-neutral-200 dark:border-white/10">
            <div
              className="w-7 h-7 rounded-full bg-cyan-100 dark:bg-cyan-950 border border-cyan-500/40 text-cyan-800 dark:text-cyan-300 font-bold flex items-center justify-center text-xs"
              title={`Logged in as ${currentUser.email} (${currentUser.role})`}
            >
              {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
            </div>
            {onLogout && (
              <button
                onClick={onLogout}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                title="Log Out of Workspace"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
