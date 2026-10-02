'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  Wrench,
  Zap,
  Check,
  Search,
  Compass,
  Cpu,
  Shield,
  Code,
  Terminal,
  FolderOpen,
  Activity,
  HardDrive,
  Database,
  Calculator,
  Plug,
  Sparkles,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { WebIcon } from '../ui/WebIcon';

export interface PopularPlugin {
  id: string;
  name: string;
  description: string;
  iconName: 'python' | 'github' | 'scraper' | 'terminal' | 'math';
  isEnabled: boolean;
}

export interface CapabilitiesModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Tools state
  autoAgentRouting: boolean;
  onToggleAutoAgentRouting: () => void;
  webSearch: boolean;
  onToggleWebSearch: () => void;
  thinkMode: boolean;
  onToggleThinkMode: () => void;
  researchMode: boolean;
  onToggleResearchMode: () => void;
  codeAnalysisMode: boolean;
  onToggleCodeAnalysisMode: () => void;
  threatAnalysisMode: boolean;
  onToggleThreatAnalysisMode: () => void;
  codeRunnerMode: boolean;
  onToggleCodeRunnerMode: () => void;
  terminalRunnerMode: boolean;
  onToggleTerminalRunnerMode: () => void;
  gitAnalysisMode: boolean;
  onToggleGitAnalysisMode: () => void;
  apiTestingMode: boolean;
  onToggleApiTestingMode: () => void;
  browserScraperMode: boolean;
  onToggleBrowserScraperMode: () => void;
  memoryRecallMode: boolean;
  onToggleMemoryRecallMode: () => void;
  onOpenSecurityModal: (tab: 'search' | 'website' | 'files' | 'knowledge', topic?: string) => void;
  // Optional / compatibility props
  plugins?: PopularPlugin[];
  onTogglePlugin?: (pluginId: string) => void;
  selectedSkills?: string[];
  onToggleSkill?: (skillId: string) => void;
  onClearSkills?: () => void;
  onOpenSkillsCatalog?: () => void;
  initialTab?: 'tools' | 'plugins' | 'skills';
}

const POPULAR_QUICK_SKILLS = [
  { id: 'python-pro', name: 'Python Pro', category: 'Coding' },
  { id: 'react-patterns', name: 'React Patterns', category: 'Frontend' },
  { id: 'code-reviewer', name: 'Code Reviewer', category: 'Quality' },
  { id: 'systematic-debugging', name: 'Systematic Debugging', category: 'Debug' },
  { id: 'frontend-developer', name: 'Frontend Dev', category: 'UI' },
  { id: 'nextjs-best-practices', name: 'Next.js Expert', category: 'Framework' },
  { id: 'data-scientist', name: 'Data Scientist', category: 'Data' },
  { id: 'security-audit', name: 'Security Audit', category: 'Security' },
  { id: 'architect-review', name: 'Senior Architect', category: 'Architecture' },
  { id: 'typescript-expert', name: 'TypeScript Pro', category: 'Language' },
];

export const CapabilitiesModal: React.FC<CapabilitiesModalProps> = ({
  isOpen,
  onClose,
  autoAgentRouting,
  onToggleAutoAgentRouting,
  webSearch,
  onToggleWebSearch,
  thinkMode,
  onToggleThinkMode,
  researchMode,
  onToggleResearchMode,
  codeAnalysisMode,
  onToggleCodeAnalysisMode,
  threatAnalysisMode,
  onToggleThreatAnalysisMode,
  codeRunnerMode,
  onToggleCodeRunnerMode,
  terminalRunnerMode,
  onToggleTerminalRunnerMode,
  gitAnalysisMode,
  onToggleGitAnalysisMode,
  apiTestingMode,
  onToggleApiTestingMode,
  browserScraperMode,
  onToggleBrowserScraperMode,
  memoryRecallMode,
  onToggleMemoryRecallMode,
  onOpenSecurityModal,
  plugins,
  onTogglePlugin,
  selectedSkills,
  onToggleSkill,
  onClearSkills,
  onOpenSkillsCatalog,
  initialTab = 'tools',
}) => {
  const [activeTab, setActiveTab] = useState<'tools' | 'plugins' | 'skills'>(initialTab);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'research' | 'analysis' | 'security' | 'dev' | 'system'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);

  // Close on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const activeToolsCount = [
    autoAgentRouting,
    webSearch,
    thinkMode,
    researchMode,
    codeAnalysisMode,
    threatAnalysisMode,
    codeRunnerMode,
    terminalRunnerMode,
    gitAnalysisMode,
    apiTestingMode,
    browserScraperMode,
    memoryRecallMode
  ].filter(Boolean).length;

  const toolDefinitions = useMemo(() => [
    {
      id: 'web-search',
      name: 'Web Search',
      description: 'Live multi-provider internet intelligence retrieval',
      category: 'research' as const,
      icon: WebIcon,
      color: 'blue',
      isActive: webSearch,
      onToggle: onToggleWebSearch,
    },
    {
      id: 'deep-research',
      name: 'Deep Research',
      description: 'Autonomous multi-page web crawler with link graph traversal',
      category: 'research' as const,
      icon: Compass,
      color: 'emerald',
      isActive: researchMode,
      onToggle: onToggleResearchMode,
    },
    {
      id: 'code-analysis',
      name: 'Code Analysis',
      description: 'Static AST analysis, linting, and bug diagnostics',
      category: 'analysis' as const,
      icon: Cpu,
      color: 'purple',
      isActive: codeAnalysisMode,
      onToggle: onToggleCodeAnalysisMode,
    },
    {
      id: 'threat-model',
      name: 'Threat Modeling',
      description: 'Security boundary and attack vector evaluation',
      category: 'security' as const,
      icon: Shield,
      color: 'rose',
      isActive: threatAnalysisMode,
      onToggle: onToggleThreatAnalysisMode,
    },
    {
      id: 'code-runner',
      name: 'Code Runner',
      description: 'Python, TypeScript & shell sandbox execution',
      category: 'dev' as const,
      icon: Zap,
      color: 'amber',
      isActive: codeRunnerMode,
      onToggle: onToggleCodeRunnerMode,
    },
    {
      id: 'terminal-exec',
      name: 'Terminal Runner',
      description: 'Local shell execution, ZIP extract, CLI tools',
      category: 'dev' as const,
      icon: Terminal,
      color: 'neutral',
      isActive: terminalRunnerMode,
      onToggle: onToggleTerminalRunnerMode,
    },
    {
      id: 'git-analysis',
      name: 'Git Explorer',
      description: 'Repository commit log, diffs & branch triage',
      category: 'dev' as const,
      icon: Code,
      color: 'indigo',
      isActive: gitAnalysisMode,
      onToggle: onToggleGitAnalysisMode,
    },
    {
      id: 'api-testing',
      name: 'API Testing',
      description: 'HTTP request payload validation & header inspection',
      category: 'dev' as const,
      icon: Activity,
      color: 'cyan',
      isActive: apiTestingMode,
      onToggle: onToggleApiTestingMode,
    },
    {
      id: 'browser-scraper',
      name: 'Browser Scraper',
      description: 'Interactive live DOM & webpage markdown extractor',
      category: 'system' as const,
      icon: WebIcon,
      color: 'teal',
      isActive: browserScraperMode,
      onToggle: onToggleBrowserScraperMode,
    },
    {
      id: 'memory-recall',
      name: 'Memory Recall',
      description: 'Persistent cross-session entity & fact retrieval',
      category: 'system' as const,
      icon: HardDrive,
      color: 'amber',
      isActive: memoryRecallMode,
      onToggle: onToggleMemoryRecallMode,
    },
    {
      id: 'files-modal',
      name: 'Workspace Files',
      description: 'Browse, inspect, and link local project files',
      category: 'system' as const,
      icon: FolderOpen,
      color: 'neutral',
      isAction: true,
      onAction: () => {
        onClose();
        onOpenSecurityModal('files');
      }
    },
    {
      id: 'knowledge-modal',
      name: 'Knowledge Base',
      description: 'Persistent vectors & document collection manager',
      category: 'system' as const,
      icon: Database,
      color: 'blue',
      isAction: true,
      onAction: () => {
        onClose();
        onOpenSecurityModal('knowledge');
      }
    },
    {
      id: 'security-lab-modal',
      name: 'Security Lab Operations',
      description: 'Open full authorized security workstation & audit lab',
      category: 'security' as const,
      icon: Shield,
      color: 'rose',
      isAction: true,
      onAction: () => {
        onClose();
        onOpenSecurityModal('search', 'Security Lab Operations');
      }
    }
  ], [
    webSearch, onToggleWebSearch,
    researchMode, onToggleResearchMode,
    codeAnalysisMode, onToggleCodeAnalysisMode,
    threatAnalysisMode, onToggleThreatAnalysisMode,
    codeRunnerMode, onToggleCodeRunnerMode,
    terminalRunnerMode, onToggleTerminalRunnerMode,
    gitAnalysisMode, onToggleGitAnalysisMode,
    apiTestingMode, onToggleApiTestingMode,
    browserScraperMode, onToggleBrowserScraperMode,
    memoryRecallMode, onToggleMemoryRecallMode,
    onClose, onOpenSecurityModal
  ]);

  const filteredTools = useMemo(() => {
    return toolDefinitions.filter((t) => {
      const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
      const matchesSearch =
        !searchQuery.trim() ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [toolDefinitions, categoryFilter, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden text-neutral-900 dark:text-neutral-100 select-none animate-in fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 pb-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div
              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
              className="w-9 h-9 rounded-2xl flex items-center justify-center shadow-sm"
            >
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-neutral-900 dark:text-white">Tools & Capabilities Hub</h2>
                <span
                  style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)', color: 'var(--accent-text)' }}
                  className="text-[10px] font-mono font-bold border px-2 py-0.5 rounded-full"
                >
                  {activeToolsCount} Active
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Configure live web search, code sandbox, threat modeling, and local execution tools.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto px-4 sm:px-5 py-3.5 flex-1 scrollbar-thin">
          <div className="space-y-3.5">
              {/* Auto Agent Routing Banner */}
              <div
                style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)' }}
                className="p-3.5 rounded-2xl border flex items-center justify-between gap-3 shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    style={autoAgentRouting ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                    className={`p-2.5 rounded-xl transition-colors ${autoAgentRouting ? 'shadow-sm' : 'bg-neutral-200 dark:bg-[#252525] text-neutral-500'}`}
                  >
                    <Zap className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-neutral-900 dark:text-white">Auto Agent Routing</span>
                      <span
                        style={autoAgentRouting ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                        className={`text-[10px] font-mono px-2 py-0.2 rounded-full font-bold ${autoAgentRouting ? '' : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500'}`}
                      >
                        {autoAgentRouting ? 'ENABLED' : 'MANUAL'}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {autoAgentRouting
                        ? 'DEDSEC dynamically routes to the best model and dispatches tools automatically per prompt.'
                        : 'Only manually enabled tools below will be executed.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onToggleAutoAgentRouting}
                  style={autoAgentRouting ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center cursor-pointer shrink-0 ${
                    autoAgentRouting ? 'justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                  }`}
                  title={autoAgentRouting ? "Disable Auto Routing" : "Enable Auto Agent Routing"}
                >
                  <div className="w-5 h-5 rounded-full bg-white shadow-md" />
                </button>
              </div>

              {/* Search & Category Pills Row */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
                {/* Search Bar */}
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tools..."
                    className="w-full bg-neutral-100 dark:bg-[#1f1f1f] border border-neutral-200 dark:border-neutral-800 rounded-xl pl-8.5 pr-3 py-1.5 text-xs text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1 overflow-x-auto text-[11px] font-medium no-scrollbar py-0.5">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'research', label: 'Research' },
                    { id: 'analysis', label: 'Analysis' },
                    { id: 'security', label: 'Security' },
                    { id: 'dev', label: 'Dev' },
                    { id: 'system', label: 'System' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id as any)}
                      style={
                        categoryFilter === cat.id
                          ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)', borderColor: 'transparent' }
                          : undefined
                      }
                      className={`px-2.5 py-1 rounded-full whitespace-nowrap transition-colors cursor-pointer border ${
                        categoryFilter === cat.id
                          ? 'font-bold shadow-xs'
                          : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-[#1e1e1e] dark:hover:bg-[#262626] text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2-Column Tools Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {filteredTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <div
                      key={tool.id}
                      onClick={() => {
                        if (tool.isAction && tool.onAction) {
                          tool.onAction();
                        } else if (tool.onToggle) {
                          tool.onToggle();
                        }
                      }}
                      style={tool.isActive ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)' } : undefined}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                        tool.isActive
                          ? 'shadow-2xs'
                          : 'bg-neutral-50/60 dark:bg-[#1c1c1c] border-neutral-200 dark:border-neutral-800/80 hover:border-neutral-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-1">
                        <div
                          style={tool.isActive ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                          className={`p-2 rounded-xl shrink-0 ${
                            tool.isActive
                              ? 'shadow-xs'
                              : 'bg-neutral-200/80 dark:bg-[#262626] text-neutral-600 dark:text-neutral-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">
                            {tool.name}
                          </div>
                          <div className="text-[10px] text-neutral-500 dark:text-neutral-400 line-clamp-1">
                            {tool.description}
                          </div>
                        </div>
                      </div>

                      {tool.isAction ? (
                        <div className="flex items-center gap-1 text-[10px] font-semibold text-neutral-400 group-hover:text-neutral-600 shrink-0">
                          <span>Open</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </div>
                      ) : (
                        <div
                          style={tool.isActive ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                          className={`w-8 h-4.5 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
                            tool.isActive ? 'justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                          }`}
                        >
                          <div className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:px-5 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0 bg-neutral-50/70 dark:bg-[#181818]">
          <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium truncate">
            {activeToolsCount} Tools Active • Sandboxed Execution Enabled
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
              className="px-5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-sm hover:opacity-90 active:scale-95"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
