'use client';

import React, { useState } from 'react';
import {
  Shield,
  FileText,
  Database,
  Search,
  Check,
  X,
  Sliders,
  Sparkles,
  Layers,
  ArrowRight,
  Terminal,
  Clock
} from 'lucide-react';
import { WebIcon } from '../ui/WebIcon';

interface SecurityResearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartResearch: (config: {
    mode: string;
    sourceUrl: string;
    researchTopic: string;
    strategy: 'BFS' | 'DFS' | 'SMART';
    maxDepth: number;
    maxPages: number;
    sameDomainOnly: boolean;
    followExternalLinks: boolean;
    saveKnowledge: boolean;
  }) => void;
  initialTopic?: string;
  initialUrl?: string;
  initialTab?: 'search' | 'website' | 'files' | 'knowledge';
}

export const SecurityResearchModal: React.FC<SecurityResearchModalProps> = ({
  isOpen,
  onClose,
  onStartResearch,
  initialTopic = '',
  initialUrl = '',
  initialTab = 'website'
}) => {
  const [activeTab, setActiveTab] = useState<'search' | 'website' | 'files' | 'knowledge'>(initialTab);
  const [sourceUrl, setSourceUrl] = useState(initialUrl || 'https://');
  const [researchTopic, setResearchTopic] = useState(initialTopic || '');
  const [strategy, setStrategy] = useState<'BFS' | 'DFS' | 'SMART'>('SMART');
  const [maxDepth, setMaxDepth] = useState<number>(3);
  const [maxPages, setMaxPages] = useState<number>(25);
  const [sameDomainOnly, setSameDomainOnly] = useState<boolean>(true);
  const [followExternalLinks, setFollowExternalLinks] = useState<boolean>(false);
  const [saveKnowledge, setSaveKnowledge] = useState<boolean>(true);

  React.useEffect(() => {
    if (isOpen) {
      if (initialTab) setActiveTab(initialTab);
      if (initialTopic) setResearchTopic(initialTopic);
      if (initialUrl) setSourceUrl(initialUrl);
    }
  }, [isOpen, initialTab, initialTopic, initialUrl]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartResearch({
      mode: activeTab,
      sourceUrl: sourceUrl.trim(),
      researchTopic: researchTopic.trim(),
      strategy,
      maxDepth,
      maxPages,
      sameDomainOnly,
      followExternalLinks,
      saveKnowledge
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-neutral-900 dark:text-neutral-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div 
              style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)', color: 'var(--accent-primary)' }}
              className="p-2 rounded-xl border"
            >
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>SECURITY RESEARCH & WEBSITE EXPLORER</span>
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Controlled, rate-limited research, topic-focused crawling, and knowledge extraction
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-4 gap-1 p-2 m-4 mb-2 bg-neutral-100 dark:bg-[#121212] rounded-2xl border border-neutral-200 dark:border-neutral-800/80 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'search'
                ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('website')}
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'website'
                ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
            }`}
          >
            <WebIcon className="w-3.5 h-3.5" />
            <span>Explore Site</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('files')}
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'files'
                ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Local Files</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('knowledge')}
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'knowledge'
                ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Knowledge</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="px-6 py-3 space-y-4">
          {/* Source URL */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
              Source URL
            </label>
            <div className="relative">
              <input
                type="text"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://example.com/docs"
                className="w-full bg-neutral-50 dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 rounded-xl px-3.5 py-2.5 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-blue-500 font-mono"
                required={activeTab === 'website'}
              />
            </div>
          </div>

          {/* Research Topic */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
              Research Topic
            </label>
            <input
              type="text"
              value={researchTopic}
              onChange={(e) => setResearchTopic(e.target.value)}
              placeholder="e.g. API authentication security, release schedule, CVE analysis"
              className="w-full bg-neutral-50 dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 rounded-xl px-3.5 py-2.5 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-blue-500"
              required
            />
          </div>

          {/* Strategy & Limits Row */}
          <div className="grid grid-cols-3 gap-3">
            {/* Strategy */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Strategy
              </label>
              <div className="flex bg-neutral-100 dark:bg-[#121212] p-1 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs">
                {(['BFS', 'DFS', 'SMART'] as const).map((strat) => (
                  <button
                    key={strat}
                    type="button"
                    onClick={() => setStrategy(strat)}
                    style={strategy === strat ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                    className={`flex-1 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      strategy === strat
                        ? 'shadow-2xs'
                        : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
                    }`}
                  >
                    {strat}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Depth */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Max Depth
              </label>
              <select
                value={maxDepth}
                onChange={(e) => setMaxDepth(Number(e.target.value))}
                className="w-full bg-neutral-50 dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 cursor-pointer"
              >
                <option value={1}>1 (Root only)</option>
                <option value={2}>2 (Direct links)</option>
                <option value={3}>3 (Balanced depth)</option>
                <option value={4}>4 (Deep documentation)</option>
                <option value={5}>5 (Exhaustive)</option>
              </select>
            </div>

            {/* Max Pages */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Max Pages
              </label>
              <select
                value={maxPages}
                onChange={(e) => setMaxPages(Number(e.target.value))}
                className="w-full bg-neutral-50 dark:bg-[#121212] border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 cursor-pointer"
              >
                <option value={10}>10 pages</option>
                <option value={25}>25 pages</option>
                <option value={50}>50 pages</option>
                <option value={100}>100 pages</option>
              </select>
            </div>
          </div>

          {/* Toggles */}
          <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800/80 space-y-2">
            <div className="flex items-center justify-between text-xs py-1">
              <div>
                <span className="font-medium text-neutral-800 dark:text-neutral-200">Same Domain Only</span>
                <p className="text-[11px] text-neutral-500">Prevent crawler from leaving target origin domain</p>
              </div>
              <button
                type="button"
                onClick={() => setSameDomainOnly(!sameDomainOnly)}
                style={sameDomainOnly ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  sameDomainOnly ? '' : 'bg-neutral-200 dark:bg-neutral-800'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    sameDomainOnly ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs py-1">
              <div>
                <span className="font-medium text-neutral-800 dark:text-neutral-200">Follow External References</span>
                <p className="text-[11px] text-neutral-500">Inspect external documentation references</p>
              </div>
              <button
                type="button"
                onClick={() => setFollowExternalLinks(!followExternalLinks)}
                style={followExternalLinks ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  followExternalLinks ? '' : 'bg-neutral-200 dark:bg-neutral-800'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    followExternalLinks ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs py-1">
              <div>
                <span className="font-medium text-neutral-800 dark:text-neutral-200">Save to Knowledge Base</span>
                <p className="text-[11px] text-neutral-500">Persist extracted Knowledge Pack for future conversations</p>
              </div>
              <button
                type="button"
                onClick={() => setSaveKnowledge(!saveKnowledge)}
                style={saveKnowledge ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  saveKnowledge ? '' : 'bg-neutral-200 dark:bg-neutral-800'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    saveKnowledge ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
              className="px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md hover:opacity-90 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Start Research</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
