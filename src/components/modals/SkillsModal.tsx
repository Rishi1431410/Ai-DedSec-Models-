'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  Wrench,
  Plus,
  Check,
  Sparkles,
  Code,
  Shield,
  Bot,
  Cloud,
  Eye,
  Sliders,
  FolderPlus
} from 'lucide-react';
import { WebIcon } from '../ui/WebIcon';

export interface SkillItem {
  id: string;
  name: string;
  category: 'CODING' | 'SECURITY' | 'INTELLIGENCE' | 'VISION' | 'SYSTEM' | 'AI_AGENTS' | 'CLOUD_DEVOPS';
  description: string;
  whatItDoes: string;
  whenToUse: string;
  isDefault: boolean;
  isEnabled: boolean;
}

interface SkillsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSkills: string[];
  onToggleSkill: (skillId: string) => void;
  onSelectSkills?: (skillIds: string[]) => void;
  onClearSkills?: () => void;
}

export const SkillsModal: React.FC<SkillsModalProps> = ({
  isOpen,
  onClose,
  selectedSkills,
  onToggleSkill,
  onSelectSkills,
  onClearSkills
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [totalSkills, setTotalSkills] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // New skill form state
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillDesc, setNewSkillDesc] = useState('');
  const [newSkillContent, setNewSkillContent] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);

  const fetchSkills = async (q = searchQuery, cat = activeCategory) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (cat !== 'ALL') params.set('category', cat);
      params.set('limit', '100'); // top 100 per search

      const res = await fetch(`/api/skills?${params.toString()}`);
      const data = await res.json();
      setSkills(data.skills || []);
      setTotalSkills(data.total || 0);
    } catch (err) {
      console.error('Failed to fetch skills:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSkills(searchQuery, activeCategory);
    }
  }, [isOpen, activeCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchSkills(searchQuery, activeCategory);
  };

  const handleCreateSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    setCreateLoading(true);
    try {
      const res = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          name: newSkillName.trim(),
          description: newSkillDesc.trim(),
          content: newSkillContent.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setCreateSuccess(`Skill '${data.skillId}' created!`);
        onToggleSkill(data.skillId); // Automatically select it
        setTimeout(() => {
          setIsCreatingNew(false);
          setNewSkillName('');
          setNewSkillDesc('');
          setNewSkillContent('');
          setCreateSuccess(null);
          fetchSkills();
        }, 1200);
      }
    } catch (err) {
      console.error('Error creating skill:', err);
    } finally {
      setCreateLoading(false);
    }
  };

  if (!isOpen) return null;

  const categories = [
    { id: 'ALL', label: 'All Skills', icon: Wrench },
    { id: 'CODING', label: 'Coding & Dev', icon: Code },
    { id: 'SECURITY', label: 'Security & Pentest', icon: Shield },
    { id: 'AI_AGENTS', label: 'AI & Agents', icon: Bot },
    { id: 'CLOUD_DEVOPS', label: 'Cloud & DevOps', icon: Cloud },
    { id: 'INTELLIGENCE', label: 'Web & Research', icon: WebIcon },
    { id: 'VISION', label: 'Vision & Media', icon: Eye }
  ];

  // Pin enabled skills to top
  const sortedSkills = [...skills].sort((a, b) => {
    const aSelected = selectedSkills.includes(a.id) ? 1 : 0;
    const bSelected = selectedSkills.includes(b.id) ? 1 : 0;
    if (aSelected !== bSelected) {
      return bSelected - aSelected;
    }
    return a.name.localeCompare(b.name);
  });

  // Calculate select-all state for current view
  const currentSkillIds = skills.map((s) => s.id);
  const allCurrentSelected =
    currentSkillIds.length > 0 && currentSkillIds.every((id) => selectedSkills.includes(id));
  const someCurrentSelected =
    currentSkillIds.some((id) => selectedSkills.includes(id)) && !allCurrentSelected;

  const handleToggleSelectAllCurrent = () => {
    if (onSelectSkills) {
      if (allCurrentSelected) {
        // Deselect all current skills
        const next = selectedSkills.filter((id) => !currentSkillIds.includes(id));
        onSelectSkills(next);
      } else {
        // Select all current skills (union)
        const nextSet = new Set([...selectedSkills, ...currentSkillIds]);
        onSelectSkills(Array.from(nextSet));
      }
    } else {
      // Fallback toggling
      if (allCurrentSelected) {
        currentSkillIds.forEach((id) => {
          if (selectedSkills.includes(id)) onToggleSkill(id);
        });
      } else {
        currentSkillIds.forEach((id) => {
          if (!selectedSkills.includes(id)) onToggleSkill(id);
        });
      }
    }
  };

  const activeCategoryObj = categories.find((c) => c.id === activeCategory);
  const categoryTitle = activeCategoryObj ? activeCategoryObj.label : 'Current Category';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150 select-none cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl flex flex-col h-[85vh] max-h-[750px] overflow-hidden text-neutral-900 dark:text-neutral-100 cursor-default"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#181818]">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-2xl border flex items-center justify-center shadow-xs"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-soft-border)',
                color: 'var(--accent-primary)'
              }}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-neutral-900 dark:text-white tracking-tight">Agent Skills Catalog</h2>
                <span 
                  className="text-[11px] font-mono px-2.5 py-0.5 rounded-full border font-bold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-text)',
                    borderColor: 'var(--accent-soft-border)'
                  }}
                >
                  {totalSkills.toLocaleString()} skills available
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Inject expert rules, architectural constraints & security directives into the AI runtime
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCreatingNew(!isCreatingNew)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isCreatingNew ? 'Browse Skills' : 'Create New Skill'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-800 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Currently Active Skills Ribbon */}
        {selectedSkills.length > 0 && (
          <div className="px-6 py-2.5 bg-neutral-50 dark:bg-[#101010] border-b border-neutral-200 dark:border-neutral-800/80 flex items-center justify-between gap-3 overflow-x-auto">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                <span>Active Skills ({selectedSkills.length}):</span>
              </span>
              {selectedSkills.map((sid) => (
                <span
                  key={sid}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.8 rounded-full bg-white dark:bg-[#202020] text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700/80 text-[11px] font-mono shadow-xs"
                >
                  <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>#</span>
                  <span>{sid}</span>
                  <button
                    onClick={() => onToggleSkill(sid)}
                    className="hover:text-rose-500 dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            {onClearSkills && (
              <button
                onClick={onClearSkills}
                className="text-xs text-neutral-500 hover:text-rose-600 dark:text-neutral-400 dark:hover:text-rose-400 transition-colors whitespace-nowrap cursor-pointer px-2 py-1 rounded-lg hover:bg-neutral-200/60 dark:hover:bg-neutral-800"
              >
                Clear all
              </button>
            )}
          </div>
        )}

        {isCreatingNew ? (
          /* Create New Skill Form */
          <form onSubmit={handleCreateSkill} className="flex-1 overflow-y-auto p-6 space-y-4 bg-neutral-50 dark:bg-[#141414]">
            <div className="bg-white dark:bg-[#181818] p-5 rounded-3xl border border-neutral-200 dark:border-neutral-800 space-y-3.5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Add New Skill to ./skills Directory</span>
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Create a customized agent skill. This creates a dedicated folder under{' '}
                <code className="text-blue-600 dark:text-blue-400 font-mono">./skills/&lt;skill-name&gt;/SKILL.md</code> which the agent will reference during execution.
              </p>

              {createSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-400 font-medium">
                  {createSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Skill Name / Slug
                </label>
                <input
                  type="text"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="e.g. fast-api-expert, rust-embedded, ctf-forensics"
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#121212] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-blue-500 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Short Description
                </label>
                <input
                  type="text"
                  value={newSkillDesc}
                  onChange={(e) => setNewSkillDesc(e.target.value)}
                  placeholder="Brief summary of domain expertise and when to trigger this skill"
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#121212] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Directives & Instructions (Markdown)
                </label>
                <textarea
                  value={newSkillContent}
                  onChange={(e) => setNewSkillContent(e.target.value)}
                  rows={8}
                  placeholder={`## Instructions\n1. Always confirm requirements...\n2. Use strict type safety...\n3. Prioritize clean modular architecture.`}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#121212] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-blue-500 font-mono resize-none leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(false)}
                  className="px-4 py-2 rounded-full text-xs font-medium text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLoading || !newSkillName.trim()}
                  style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                  className="px-5 py-2 rounded-full text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-colors cursor-pointer shadow-sm"
                >
                  {createLoading ? 'Saving...' : 'Create & Activate Skill'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          /* Normal Browse & Search Interface */
          <>
            {/* Search & Categories Bar */}
            <div className="px-6 py-3 border-b border-neutral-200 dark:border-neutral-800 space-y-2.5 bg-white dark:bg-[#181818]">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    fetchSkills(e.target.value, activeCategory);
                  }}
                  placeholder="Search among 2,000+ skills (e.g. python, cyber, security, fast-api, nextjs, c++)..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-neutral-50 dark:bg-[#121212] border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:border-blue-500 focus:outline-none transition-all"
                />
              </form>

              {/* Category Pills & Bulk Action */}
              <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
                <div className="flex items-center gap-1.5">
                  {categories.map((cat) => {
                    const Icon = cat.icon;
                    const isActive = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                          isActive
                            ? 'shadow-md'
                            : 'bg-neutral-100 dark:bg-[#1e1e1e] text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                        }`}
                        style={isActive ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)', borderColor: 'var(--accent-primary)' } : undefined}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Select All Button for Current Category */}
                {skills.length > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleSelectAllCurrent}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                      allCurrentSelected
                        ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60'
                        : 'border'
                    }`}
                    style={!allCurrentSelected ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)', color: 'var(--accent-text)' } : undefined}
                    title={
                      allCurrentSelected
                        ? `Deselect all skills in ${categoryTitle}`
                        : `Select all skills in ${categoryTitle}`
                    }
                  >
                    <Check 
                      className="w-3.5 h-3.5" 
                      style={!allCurrentSelected ? { color: 'var(--accent-primary)' } : undefined} 
                    />
                    <span>
                      {allCurrentSelected
                        ? `Deselect All (${skills.length})`
                        : `Select All ${categoryTitle} (${skills.length})`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Skills Grid - Enabled Skills Pinned at Top */}
            <div className="flex-1 overflow-y-auto p-6 bg-[#f9f9f9] dark:bg-[#141414]">
              {loading ? (
                <div className="h-48 flex items-center justify-center text-xs text-neutral-500 animate-pulse font-mono">
                  Scanning 2,000+ skills in ./skills...
                </div>
              ) : sortedSkills.length === 0 ? (
                <div className="h-48 flex flex-col items-center justify-center text-center space-y-2">
                  <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">No matching skills found</p>
                  <p className="text-xs text-neutral-400 dark:text-neutral-500">Try searching for a different keyword or create a new skill.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {sortedSkills.map((skill) => {
                    const isSelected = selectedSkills.includes(skill.id);
                    return (
                      <div
                        key={skill.id}
                        onClick={() => onToggleSkill(skill.id)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between select-none ${
                          isSelected
                            ? 'shadow-md ring-1 ring-current'
                            : 'bg-white dark:bg-[#181818]/60 hover:bg-neutral-50 dark:hover:bg-[#1f1f1f] border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-700 shadow-2xs'
                        }`}
                        style={isSelected ? { borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-soft)' } : undefined}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs font-bold truncate font-mono flex items-center gap-1.5 text-neutral-900 dark:text-white">
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'var(--accent-primary)' }} />}
                              <span>{skill.name}</span>
                            </h4>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                                isSelected
                                  ? ''
                                  : 'bg-neutral-100 dark:bg-[#222] text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700/60'
                              }`}
                              style={isSelected ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)', borderColor: 'var(--accent-soft-border)' } : undefined}
                            >
                              {skill.category}
                            </span>
                          </div>
                          <p className="text-xs line-clamp-2 leading-relaxed text-neutral-600 dark:text-neutral-400">
                            {skill.description}
                          </p>
                        </div>

                        <div className={`flex items-center justify-between pt-3 mt-2 border-t text-[11px] ${isSelected ? 'border-neutral-200/60 dark:border-neutral-800/80' : 'border-neutral-100 dark:border-neutral-800/80 text-neutral-500 dark:text-neutral-400'}`}>
                          <span
                            className={isSelected ? 'font-semibold flex items-center gap-1' : 'text-neutral-500 dark:text-neutral-400'}
                            style={isSelected ? { color: 'var(--accent-text)' } : undefined}
                          >
                            {isSelected ? '✓ Active for current chat' : 'Click to activate'}
                          </span>
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'shadow-xs'
                                : 'border border-neutral-300 dark:border-neutral-700 text-transparent'
                            }`}
                            style={isSelected ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* Footer */}
        <div className="px-6 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#181818] flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
          <span>Selected skills will strictly govern how the AI executes code, tasks, and security analysis.</span>
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-full font-semibold transition-colors cursor-pointer shadow-sm"
            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
