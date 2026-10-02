'use client';

import React, { useState, useEffect } from 'react';
import {
  Brain,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Plus,
  RefreshCw,
  Sparkles,
  Database,
  FileCheck,
  Search,
  Trash2,
  Edit2,
  Tag,
  Activity,
  Layers,
  ArrowRight,
  Sliders,
  Check,
  Target,
  Lock,
  ListTodo,
  ShieldAlert
} from 'lucide-react';
import { MemoryEntry, MemoryAuditLog, MemoryCategory, MemoryScope, MemoryLayer } from '@/lib/memory/persistent-memory';
import { ConversationLedgerData } from '@/lib/memory/ledger';
import { CanonicalState } from '@/lib/context/canonical-state';

interface MemoryLedgerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  conversationId: string;
}

export const MemoryLedgerDrawer: React.FC<MemoryLedgerDrawerProps> = ({
  isOpen,
  onClose,
  conversationId
}) => {
  const [activeTab, setActiveTab] = useState<'MEMORIES' | 'CANONICAL' | 'MILESTONES' | 'AUDIT'>('MEMORIES');
  const [canonicalState, setCanonicalState] = useState<CanonicalState | null>(null);
  const [layerFilter, setLayerFilter] = useState<string>('ALL');
  const [memories, setMemories] = useState<Array<MemoryEntry & { decayScore: number }>>([]);
  const [auditLogs, setAuditLogs] = useState<MemoryAuditLog[]>([]);
  const [loading, setLoading] = useState(false);

  // Search & Test Retrieval State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<MemoryEntry & { relevanceScore: number }> | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Cross-Chat Collective Knowledge State
  const [isScanningChats, setIsScanningChats] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [collectiveMemory, setCollectiveMemory] = useState<any>(null);

  // Add Memory Form State
  const [isAddingMemory, setIsAddingMemory] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('user_preference');
  const [newScope, setNewScope] = useState<MemoryScope>('global');
  const [newImportance, setNewImportance] = useState(4);

  // Milestone State (from original ledger)
  const [ledger, setLedger] = useState<ConversationLedgerData | null>(null);
  const [newMilestoneText, setNewMilestoneText] = useState('');
  const [isAddingMilestone, setIsAddingMilestone] = useState(false);

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');

  const fetchMemories = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/memory');
      const data = await res.json();
      if (data.memories) {
        setMemories(data.memories);
      }
      if (data.auditLogs) {
        setAuditLogs(data.auditLogs);
      }
    } catch (err) {
      console.error('Failed to fetch memories:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLedger = async () => {
    if (!conversationId) return;
    try {
      const res = await fetch(`/api/conversations/${conversationId}/ledger`);
      const data = await res.json();
      if (data.ledger) {
        setLedger(data.ledger);
      }
    } catch {
      // fallback
    }
  };

  const fetchCanonical = async () => {
    try {
      const res = await fetch(`/api/canonical?conversationId=${encodeURIComponent(conversationId || 'default-session')}`);
      const data = await res.json();
      if (data.state) {
        setCanonicalState(data.state);
      }
    } catch (err) {
      console.warn('Failed to fetch canonical state:', err);
    }
  };

  const fetchCollectiveMemory = async () => {
    try {
      const res = await fetch('/api/memory/scan-chats');
      const data = await res.json();
      if (data.success && data.collectiveMemory) {
        setCollectiveMemory(data.collectiveMemory);
      }
    } catch {}
  };

  const handleScanAllChats = async () => {
    setIsScanningChats(true);
    try {
      const res = await fetch('/api/memory/scan-chats', { method: 'POST' });
      const data = await res.json();
      if (data.success && data.collectiveMemory) {
        setCollectiveMemory(data.collectiveMemory);
        setScanNotice(
          `Synced ${data.collectiveMemory.scannedConversationsCount} past chats (${data.collectiveMemory.totalMessagesAnalyzed} msgs). Indexed ${data.collectiveMemory.extractedFactsCount} workspace facts.`
        );
        setTimeout(() => setScanNotice(null), 4500);
        fetchMemories();
      }
    } catch (err) {
      console.error('Failed to scan workspace chats:', err);
    } finally {
      setIsScanningChats(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMemories();
      fetchLedger();
      fetchCanonical();
      fetchCollectiveMemory();
    }
  }, [isOpen, conversationId]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    setIsSearching(true);
    try {
      const res = await fetch('/api/memory/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery.trim(), conversationId })
      });
      const data = await res.json();
      setSearchResults(data.memories || []);
    } catch (err) {
      console.error('Failed to search memories:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleCreateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    try {
      const res = await fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newContent.trim(),
          category: newCategory,
          scope: newScope,
          importance: newImportance
        })
      });
      if (res.ok) {
        setNewContent('');
        setIsAddingMemory(false);
        fetchMemories();
      }
    } catch (err) {
      console.error('Failed to add memory:', err);
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editingContent.trim()) return;
    try {
      await fetch('/api/memory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, content: editingContent.trim() })
      });
      setEditingId(null);
      fetchMemories();
    } catch (err) {
      console.error('Failed to edit memory:', err);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    if (!window.confirm('Delete this memory from the persistent cross-model ledger?')) return;
    try {
      await fetch(`/api/memory?id=${id}`, { method: 'DELETE' });
      fetchMemories();
      if (searchResults) {
        setSearchResults((prev) => prev ? prev.filter((m) => m.id !== id) : null);
      }
    } catch (err) {
      console.error('Failed to delete memory:', err);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear all persistent memories? This cannot be undone.')) return;
    try {
      await fetch('/api/memory?all=true', { method: 'DELETE' });
      fetchMemories();
      setSearchResults(null);
    } catch (err) {
      console.error('Failed to clear memories:', err);
    }
  };

  const handleAddMilestone = async () => {
    if (!newMilestoneText.trim() || !ledger) return;
    const updatedMilestones = [
      ...ledger.milestonesDone,
      {
        id: 'ms-' + Date.now(),
        timestamp: new Date().toISOString(),
        description: newMilestoneText.trim()
      }
    ];

    try {
      const res = await fetch(`/api/conversations/${conversationId}/ledger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ milestonesDone: updatedMilestones })
      });
      const data = await res.json();
      if (data.ledger) {
        setLedger(data.ledger);
        setNewMilestoneText('');
        setIsAddingMilestone(false);
      }
    } catch (err) {
      console.error('Failed to add milestone:', err);
    }
  };

  const displayedMemories = (searchResults || memories).filter((m) => {
    if (layerFilter !== 'ALL') {
      const memLayer =
        m.layer ||
        (m.category === 'user_preference' || m.category === 'project_fact'
          ? 'semantic'
          : m.category === 'instruction' || m.category === 'code_pattern'
          ? 'procedural'
          : 'episodic');
      if (memLayer !== layerFilter) return false;
    }
    if (categoryFilter === 'ALL') return true;
    if (categoryFilter === 'session') return m.scope === 'session';
    return m.category === categoryFilter;
  });

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
        onClick={onClose}
      />
      <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[460px] bg-white dark:bg-[#181818] border-l border-[#e5e5e5] dark:border-neutral-800 shadow-2xl flex flex-col font-sans text-[#0d0d0d] dark:text-[#ececec] animate-in slide-in-from-right duration-200 select-none">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e5e5e5] dark:border-neutral-800 bg-[#fafafa] dark:bg-[#1e1e1e] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
            className="w-8 h-8 rounded-xl flex items-center justify-center shadow-sm"
          >
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-neutral-900 dark:text-white tracking-tight flex items-center gap-1.5">
              <span>Memory & Canonical Ledger</span>
              <span
                style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)', color: 'var(--accent-text)' }}
                className="px-1.5 py-0.2 rounded-full text-[9px] font-mono border"
              >
                v2.1
              </span>
            </div>
            <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
              Continuity across all cloud & local models
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              fetchMemories();
              fetchLedger();
              fetchCanonical();
            }}
            title="Refresh memory store"
            className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} style={loading ? { color: 'var(--accent-primary)' } : undefined} />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#e5e5e5] dark:border-neutral-800 bg-[#f3f3f3] dark:bg-[#181818] px-3 pt-2 text-xs font-semibold gap-1 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('MEMORIES')}
          style={activeTab === 'MEMORIES' ? { color: 'var(--accent-primary)' } : undefined}
          className={`px-3 py-2 rounded-t-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
            activeTab === 'MEMORIES'
              ? 'bg-white dark:bg-[#1e1e1e] border-t border-x border-[#e5e5e5] dark:border-neutral-800 shadow-2xs font-bold'
              : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
          }`}
        >
          <Brain className="w-3.5 h-3.5" />
          <span>Memories ({memories.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('CANONICAL')}
          className={`px-3 py-2 rounded-t-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
            activeTab === 'CANONICAL'
              ? 'bg-white dark:bg-[#1e1e1e] text-blue-700 dark:text-blue-300 border-t border-x border-[#e5e5e5] dark:border-neutral-800 shadow-2xs font-bold'
              : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
          }`}
        >
          <Target className="w-3.5 h-3.5 text-blue-500" />
          <span>Canonical State</span>
        </button>

        <button
          onClick={() => setActiveTab('AUDIT')}
          className={`px-3 py-2 rounded-t-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
            activeTab === 'AUDIT'
              ? 'bg-white dark:bg-[#1e1e1e] text-purple-700 dark:text-purple-300 border-t border-x border-[#e5e5e5] dark:border-neutral-800 shadow-2xs font-bold'
              : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Audit Log ({auditLogs.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('MILESTONES')}
          className={`px-3 py-2 rounded-t-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
            activeTab === 'MILESTONES'
              ? 'bg-white dark:bg-[#1e1e1e] text-purple-700 dark:text-purple-300 border-t border-x border-[#e5e5e5] dark:border-neutral-800 shadow-2xs font-bold'
              : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
          }`}
        >
          <FileCheck className="w-3.5 h-3.5" />
          <span>Action Ledger</span>
        </button>
      </div>

      {/* TAB 1: PERSISTENT CROSS-MODEL MEMORIES */}
      {activeTab === 'MEMORIES' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Deep Historical Chat Knowledge Synthesis Banner */}
          <div
            style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)' }}
            className="p-3 rounded-2xl border flex items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: 'var(--accent-text)' }}>
                  <span>Collective Chat Memory</span>
                  <span
                    style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)', color: 'var(--accent-text)' }}
                    className="px-1.5 py-0.2 rounded-full text-[9px] border"
                  >
                    Cross-Model Sync
                  </span>
                </div>
                <div className="text-[10px] text-neutral-600 dark:text-neutral-400 truncate">
                  {collectiveMemory
                    ? `${collectiveMemory.scannedConversationsCount} past chats & ${collectiveMemory.extractedFactsCount} facts synced with all models`
                    : 'All models scan past chats to maintain 100% complete knowledge of previous work.'}
                </div>
              </div>
            </div>
            <button
              onClick={handleScanAllChats}
              disabled={isScanningChats}
              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
              className="px-3 py-1.5 rounded-xl text-[10px] font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer shrink-0 disabled:opacity-50 hover:opacity-90 active:scale-95"
            >
              <RefreshCw className={`w-3 h-3 ${isScanningChats ? 'animate-spin' : ''}`} />
              <span>{isScanningChats ? 'Scanning...' : 'Sync Past Chats'}</span>
            </button>
          </div>

          {scanNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-[10px] flex items-center gap-1.5 animate-in fade-in">
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{scanNotice}</span>
            </div>
          )}

          {/* Telemetry Overview Cards */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 text-center shadow-2xs">
              <div className="text-[10px] uppercase font-semibold text-neutral-500">Global Facts</div>
              <div className="text-sm font-bold text-neutral-900 dark:text-white mt-0.5">
                {memories.filter((m) => m.scope === 'global').length}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 text-center shadow-2xs">
              <div className="text-[10px] uppercase font-semibold text-neutral-500">Preferences</div>
              <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--accent-primary)' }}>
                {memories.filter((m) => m.category === 'user_preference').length}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 text-center shadow-2xs">
              <div className="text-[10px] uppercase font-semibold text-neutral-500">Active Decay</div>
              <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {memories.length > 0
                  ? `${Math.round(memories.reduce((acc, m) => acc + m.decayScore, 0) / memories.length * 100)}%`
                  : '100%'}
              </div>
            </div>
          </div>

          {/* Semantic Search & RAG Test */}
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Test semantic recall (e.g. 'What language do I like?')"
              className="w-full bg-[#f9f9f9] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl pl-8 pr-16 py-2 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-500 shadow-2xs"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults(null);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-neutral-400 hover:text-neutral-700 dark:hover:text-white px-1.5 py-0.5 cursor-pointer"
              >
                Clear
              </button>
            ) : (
              <button
                type="submit"
                style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] rounded-md px-2 py-0.5 font-semibold cursor-pointer shadow-xs hover:opacity-90 active:scale-95"
              >
                Recall
              </button>
            )}
          </form>

          {/* Search Result Banner */}
          {searchResults && (
            <div
              style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)', color: 'var(--accent-text)' }}
              className="p-2.5 border rounded-xl flex items-center justify-between text-[11px] animate-in fade-in"
            >
              <span>Recalled <strong>{searchResults.length}</strong> matching memories for query: &quot;{searchQuery}&quot;</span>
              <button
                type="button"
                onClick={() => {
                  setSearchResults(null);
                  setSearchQuery('');
                }}
                className="underline font-semibold cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}

          {/* Category Filter Chips & Add Memory Button */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex flex-wrap gap-1">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'user_preference', label: 'Preferences' },
                { id: 'project_fact', label: 'Facts' },
                { id: 'instruction', label: 'Instructions' },
                { id: 'session', label: 'Session' }
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryFilter(c.id)}
                  style={categoryFilter === c.id ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                    categoryFilter === c.id
                      ? 'shadow-xs'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsAddingMemory(!isAddingMemory)}
              style={{ color: 'var(--accent-primary)' }}
              className="text-[11px] font-semibold hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Memory</span>
            </button>
          </div>

          {/* 5-Layer Architectural Filter Chips */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[10px] font-semibold border-b border-neutral-200 dark:border-neutral-800 scrollbar-none">
            <span className="text-neutral-400 mr-1 shrink-0">Layer:</span>
            {[
              { id: 'ALL', label: 'All Layers' },
              { id: 'working', label: 'Working' },
              { id: 'episodic', label: 'Episodic' },
              { id: 'semantic', label: 'Semantic' },
              { id: 'task', label: 'Task' },
              { id: 'procedural', label: 'Procedural' }
            ].map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLayerFilter(l.id)}
                style={layerFilter === l.id ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                className={`px-2 py-0.5 rounded-full whitespace-nowrap transition-colors cursor-pointer ${
                  layerFilter === l.id
                    ? 'font-bold shadow-2xs'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* Add Memory Form */}
          {isAddingMemory && (
            <form onSubmit={handleCreateMemory} className="p-3 bg-[#fafafa] dark:bg-[#202020] border border-purple-200 dark:border-purple-800 rounded-2xl space-y-2.5 shadow-sm animate-in fade-in">
              <div className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                <span>Teach New Persistent Fact / Rule</span>
              </div>

              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="e.g. Always write strict TypeScript with no any types..."
                className="w-full bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 rounded-xl p-2.5 text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-purple-500"
                rows={2}
                required
              />

              <div className="flex flex-wrap items-center gap-2 text-[10px]">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                  className="bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 rounded-lg px-2 py-1 text-neutral-800 dark:text-neutral-200"
                >
                  <option value="user_preference">User Preference</option>
                  <option value="project_fact">Project Fact</option>
                  <option value="instruction">System Instruction</option>
                  <option value="code_pattern">Code Pattern</option>
                </select>

                <select
                  value={newScope}
                  onChange={(e) => setNewScope(e.target.value as MemoryScope)}
                  className="bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 rounded-lg px-2 py-1 text-neutral-800 dark:text-neutral-200"
                >
                  <option value="global">Global (All Sessions)</option>
                  <option value="session">Session Only</option>
                </select>

                <div className="flex items-center gap-1 text-neutral-500">
                  <span>Importance:</span>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={newImportance}
                    onChange={(e) => setNewImportance(Number(e.target.value))}
                    className="w-16 accent-purple-600"
                  />
                  <span className="font-bold text-neutral-800 dark:text-neutral-200">{newImportance}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddingMemory(false)}
                  className="px-2.5 py-1 text-xs text-neutral-500 hover:text-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
                >
                  Save Fact
                </button>
              </div>
            </form>
          )}

          {/* Memories List */}
          <div className="space-y-2.5">
            {displayedMemories.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-dashed border-[#e5e5e5] dark:border-neutral-800 text-neutral-500 text-xs">
                No memories match the current filter.
              </div>
            ) : (
              displayedMemories.map((mem) => {
                const isEditing = editingId === mem.id;
                const catColor =
                  mem.category === 'user_preference'
                    ? 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300'
                    : mem.category === 'project_fact'
                    ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300'
                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300';

                return (
                  <div
                    key={mem.id}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-2xs space-y-2 transition-all hover:border-neutral-300 dark:hover:border-neutral-700"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${catColor}`}>
                          {mem.category.replace('_', ' ').toUpperCase()}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                          {mem.scope.toUpperCase()}
                        </span>

                        {'relevanceScore' in mem && (
                          <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                            {(mem.relevanceScore * 100).toFixed(0)}% MATCH
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(mem.id);
                            setEditingContent(mem.content);
                          }}
                          className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white rounded cursor-pointer"
                          title="Edit Memory"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMemory(mem.id)}
                          className="p-1 text-neutral-400 hover:text-rose-600 rounded cursor-pointer"
                          title="Delete Memory"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          value={editingContent}
                          onChange={(e) => setEditingContent(e.target.value)}
                          className="w-full bg-[#f9f9f9] dark:bg-[#181818] border border-purple-300 rounded-xl p-2 text-xs text-neutral-900 dark:text-white focus:outline-none"
                          rows={2}
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2 py-0.5 text-[11px] text-neutral-500 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(mem.id)}
                            className="px-2.5 py-0.5 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 rounded-lg text-[11px] font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-neutral-800 dark:text-neutral-200 font-medium leading-relaxed">
                        {mem.content}
                      </p>
                    )}

                    {/* Metadata: Half-life, Decay, Graph Links */}
                    <div className="flex flex-wrap items-center justify-between text-[10px] text-neutral-400 dark:text-neutral-500 pt-1 border-t border-neutral-100 dark:border-neutral-800/60">
                      <div className="flex items-center gap-2">
                        <span>Recalled: {mem.accessCount || 0}x</span>
                        <span>• Half-life: {mem.halfLifeDays}d</span>
                        {mem.graphLinks && mem.graphLinks.length > 0 && (
                          <span className="text-purple-600 dark:text-purple-400 font-medium">
                            🔗 {mem.graphLinks.length} Links
                          </span>
                        )}
                      </div>

                      <span>Retention: {Math.round(((mem as any).decayScore || (mem as any).relevanceScore || 1) * 100)}%</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Clear All Footer Button */}
          {memories.length > 0 && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={handleClearAll}
                className="text-[11px] text-neutral-400 hover:text-rose-600 cursor-pointer"
              >
                Clear all persistent memories
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AUDIT LOG */}
      {activeTab === 'AUDIT' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 text-xs">
          <div className="p-3 rounded-xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Transparent activity log showing when memories were automatically captured, updated, or recalled by AI models during reasoning.
          </div>

          <div className="space-y-2">
            {auditLogs.length === 0 ? (
              <div className="p-6 text-center text-neutral-400 text-xs">No audit logs recorded yet.</div>
            ) : (
              auditLogs.map((log) => {
                const actionBadge =
                  log.action === 'CAPTURED'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : log.action === 'RETRIEVED'
                    ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                    : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400';

                return (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-white dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 space-y-1 shadow-2xs"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${actionBadge}`}>
                        {log.action}
                      </span>
                      <span className="text-neutral-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>

                    {log.query && (
                      <div className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
                        Query: &quot;{log.query}&quot;
                      </div>
                    )}

                    {log.memoryContent && (
                      <p className="text-[11px] text-neutral-600 dark:text-neutral-400 line-clamp-2">
                        {log.memoryContent}
                      </p>
                    )}

                    {log.modelUsed && (
                      <div className="text-[9px] text-neutral-400 font-mono">Model: {log.modelUsed}</div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ACTION LEDGER & MILESTONES (Legacy Ground Truth) */}
      {activeTab === 'MILESTONES' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Project Overall Goal */}
          <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-sm">
            <div className="text-[11px] text-neutral-500 font-semibold mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>SESSION OBJECTIVE</span>
            </div>
            <div className="text-neutral-900 dark:text-white font-medium text-xs">
              {ledger?.overallGoal || 'Local-first security research, clean engineering & agent workflows'}
            </div>
          </div>

          {/* Section: Completed Actions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>COMPLETED ACTIONS ({ledger?.milestonesDone.length || 0})</span>
              </span>
              <button
                onClick={() => setIsAddingMilestone(!isAddingMilestone)}
                className="text-[11px] text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Action</span>
              </button>
            </div>

            {isAddingMilestone && (
              <div className="mb-3 p-3 bg-white dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-700 rounded-2xl shadow-sm space-y-2">
                <input
                  type="text"
                  value={newMilestoneText}
                  onChange={(e) => setNewMilestoneText(e.target.value)}
                  placeholder="e.g. Verified memory leak fix..."
                  className="w-full bg-[#f9f9f9] dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl p-2 text-neutral-900 dark:text-white text-xs focus:outline-none"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddMilestone()}
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setIsAddingMilestone(false)}
                    className="px-2.5 py-1 text-xs text-neutral-500 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddMilestone}
                    className="px-3 py-1 text-xs bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 rounded-lg font-medium cursor-pointer"
                  >
                    Save Action
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {ledger?.milestonesDone.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 text-xs shadow-2xs"
                >
                  <div className="text-neutral-900 dark:text-white font-medium">{m.description}</div>
                  {m.affectedFiles && m.affectedFiles.length > 0 && (
                    <div className="text-[10px] text-neutral-500 mt-1 flex items-center gap-1">
                      <FileCheck className="w-3 h-3 text-blue-600" />
                      <span className="truncate">{m.affectedFiles.join(', ')}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CANONICAL STATE (Active Goals, Tasks, Decisions, Handoffs) */}
      {activeTab === 'CANONICAL' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Active Goal Card */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200 dark:border-blue-900/60 shadow-sm">
            <div className="text-[10px] text-blue-700 dark:text-blue-300 font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" />
              <span>CANONICAL CONVERSATION GOAL</span>
            </div>
            <div className="text-neutral-900 dark:text-white font-semibold text-xs leading-relaxed">
              {canonicalState?.activeGoal || 'Model-Independent Context-Aware Engineering & Research'}
            </div>
            <div className="mt-2 flex items-center gap-1.5 flex-wrap">
              {canonicalState?.activeTopics.map((topic, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-full text-[10px] bg-white dark:bg-[#181818] border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 font-medium"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          {/* Locked Architectural Decisions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-500" />
                <span>LOCKED DECISIONS ({canonicalState?.decisions.length || 0})</span>
              </span>
              <span className="text-[10px] text-neutral-400 font-mono">Immutable Context</span>
            </div>

            <div className="space-y-2">
              {!canonicalState?.decisions || canonicalState.decisions.length === 0 ? (
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#202020] text-center text-neutral-400 text-xs">
                  No architectural decisions locked yet.
                </div>
              ) : (
                canonicalState.decisions.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-2xl bg-white dark:bg-[#202020] border border-neutral-200 dark:border-neutral-800 shadow-2xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 font-mono uppercase">
                        [{d.topic}]
                      </span>
                      <span className="text-[9px] text-neutral-400">Locked by {d.lockedByModel}</span>
                    </div>
                    <div className="font-semibold text-neutral-900 dark:text-white text-xs">{d.decision}</div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                      Rationale: {d.rationale}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Active Tasks Checklist */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                <ListTodo className="w-3.5 h-3.5 text-blue-600" />
                <span>ACTIVE TASKS ({canonicalState?.tasks.length || 0})</span>
              </span>
            </div>

            <div className="space-y-2">
              {!canonicalState?.tasks || canonicalState.tasks.length === 0 ? (
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#202020] text-center text-neutral-400 text-xs">
                  No tasks tracked yet.
                </div>
              ) : (
                canonicalState.tasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-2.5 rounded-xl bg-white dark:bg-[#202020] border border-neutral-200 dark:border-neutral-800 shadow-2xs flex items-center justify-between gap-2"
                  >
                    <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">
                      {t.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase shrink-0 ${
                        t.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : t.status === 'in_progress'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                          : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Model Handoff Log */}
          {canonicalState?.modelHandoffs && canonicalState.modelHandoffs.length > 0 && (
            <div>
              <div className="text-xs font-bold text-neutral-900 dark:text-white mb-2 flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-purple-500" />
                <span>CROSS-MODEL HANDOFF LOG</span>
              </div>
              <div className="space-y-1.5">
                {canonicalState.modelHandoffs.map((h, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-xl bg-neutral-50 dark:bg-[#222] border border-neutral-200 dark:border-neutral-800 text-[11px] flex items-center justify-between"
                  >
                    <span>
                      {h.fromModel || 'Initial'} →{' '}
                      <strong className="text-neutral-900 dark:text-white">{h.toModel}</strong>
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono">
                      {new Date(h.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="p-3 border-t border-[#e5e5e5] dark:border-neutral-800 bg-[#fafafa] dark:bg-[#1e1e1e] text-[11px] text-neutral-500 text-center flex items-center justify-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
        <span>Contextual RAG dynamically injects active memories into all models</span>
      </div>
    </div>
    </>
  );
};
