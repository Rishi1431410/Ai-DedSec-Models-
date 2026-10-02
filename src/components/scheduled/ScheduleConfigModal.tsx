'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Clock,
  Brain,
  Globe,
  Tag,
  Plus,
  Play,
  Check,
  RotateCw,
  ChevronDown,
  ChevronUp,
  AlertCircle
} from 'lucide-react';
import { ScheduledTask, ScheduledPreset, ModelRecord } from '@/lib/types';

interface ScheduleConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  preset?: ScheduledPreset | null;
  task?: ScheduledTask | null;
  models?: ModelRecord[];
  activeModelId?: string;
  onSave: (taskData: Partial<ScheduledTask> & { title: string }) => Promise<void>;
  onTestRun?: (taskData: Partial<ScheduledTask> & { title: string }) => Promise<void>;
}

export const ScheduleConfigModal: React.FC<ScheduleConfigModalProps> = ({
  isOpen,
  onClose,
  preset,
  task,
  models = [],
  activeModelId = 'dedsec-ai-v1',
  onSave,
  onTestRun
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('🌅');
  const [category, setCategory] = useState<ScheduledTask['category']>('brief');
  const [interval, setInterval] = useState<ScheduledTask['interval']>('daily');
  const [timeOfDay, setTimeOfDay] = useState('09:00');
  const [scheduleLabel, setScheduleLabel] = useState('Every day at 9:00 AM');
  const [topics, setTopics] = useState<string[]>([]);
  const [newTopicInput, setNewTopicInput] = useState('');
  const [topicSuggestions, setTopicSuggestions] = useState<string[]>([]);
  const [useWebSearch, setUseWebSearch] = useState(true);
  const [useMemory, setUseMemory] = useState(true);
  const [outputStyle, setOutputStyle] = useState<'executive_summary' | 'bullet_brief' | 'deep_dive'>('executive_summary');
  const [modelId, setModelId] = useState('auto-agent');
  const [prompt, setPrompt] = useState('');
  const [showPromptDetails, setShowPromptDetails] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  // Initialize or reset form when task or preset changes
  useEffect(() => {
    if (!isOpen) return;

    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setIcon(task.icon || '⚡');
      setCategory(task.category || 'brief');
      setInterval(task.interval || 'daily');
      setTimeOfDay(task.timeOfDay || '09:00');
      setScheduleLabel(task.scheduleLabel || 'Every day at 9:00 AM');
      setTopics(Array.isArray(task.topics) && task.topics.length > 0 ? task.topics : ['Technology Developments', 'AI Innovations']);
      setUseWebSearch(task.useWebSearch !== undefined ? task.useWebSearch : true);
      setUseMemory(task.useMemory !== undefined ? task.useMemory : true);
      setOutputStyle(task.outputStyle || 'executive_summary');
      setModelId(task.modelId || activeModelId || 'auto-agent');
      setPrompt(task.prompt || '');
    } else if (preset) {
      setTitle(preset.title);
      setDescription(preset.description);
      setIcon(preset.icon);
      setCategory(preset.category);
      setInterval(preset.interval);
      setScheduleLabel(preset.defaultSchedule);
      setTimeOfDay(preset.interval === 'hourly' ? '12:00' : '09:00');
      setTopics(preset.defaultTopics && preset.defaultTopics.length > 0 ? preset.defaultTopics : ['AI & LLM Breakthroughs', 'Cybersecurity Alerts', 'Tech Industry Moves']);
      setTopicSuggestions(preset.topicSuggestions || ['AI Breakthroughs', 'Zero-Day CVEs', 'Tech Stocks', 'Open Source Tools', 'Compiler Tech']);
      setUseWebSearch(preset.category !== 'reading');
      setUseMemory(true);
      setOutputStyle(preset.category === 'reading' ? 'deep_dive' : 'executive_summary');
      setModelId(activeModelId || 'auto-agent');
      setPrompt(preset.prompt);
    } else {
      // Empty custom setup
      setTitle('Custom Autonomous Monitor');
      setDescription('Scheduled routine tailored to custom topics and directives');
      setIcon('⚡');
      setCategory('custom');
      setInterval('daily');
      setTimeOfDay('09:00');
      setScheduleLabel('Every day at 9:00 AM');
      setTopics(['Artificial Intelligence', 'Software Engineering']);
      setTopicSuggestions(['AI Agents', 'Cybersecurity', 'Cloud Infrastructure', 'Crypto & Web3', 'Robotics']);
      setUseWebSearch(true);
      setUseMemory(true);
      setOutputStyle('executive_summary');
      setModelId(activeModelId || 'auto-agent');
      setPrompt('Monitor the latest updates and synthesize actionable intelligence on configured topics.');
    }
  }, [isOpen, task, preset, activeModelId]);

  if (!isOpen) return null;

  const handleAddTopic = () => {
    const trimmed = newTopicInput.trim();
    if (trimmed && !topics.includes(trimmed)) {
      setTopics([...topics, trimmed]);
      setNewTopicInput('');
    }
  };

  const handleRemoveTopic = (t: string) => {
    setTopics(topics.filter(item => item !== t));
  };

  const handleToggleSuggestedTopic = (s: string) => {
    if (topics.includes(s)) {
      handleRemoveTopic(s);
    } else {
      setTopics([...topics, s]);
    }
  };

  const handleIntervalChange = (newInterval: ScheduledTask['interval']) => {
    setInterval(newInterval);
    if (newInterval === 'hourly') {
      setScheduleLabel('Every hour');
    } else if (newInterval === 'weekly') {
      setScheduleLabel(`Every week at ${timeOfDay}`);
    } else {
      setScheduleLabel(`Every day at ${timeOfDay}`);
    }
  };

  const handleTimeChange = (newTime: string) => {
    setTimeOfDay(newTime);
    if (interval === 'daily') {
      setScheduleLabel(`Every day at ${newTime}`);
    } else if (interval === 'weekly') {
      setScheduleLabel(`Weekly at ${newTime}`);
    }
  };

  const constructTaskPayload = (): Partial<ScheduledTask> & { title: string } => {
    return {
      id: task?.id,
      title: title.trim() || (preset ? preset.title : 'Scheduled Task'),
      description: description.trim() || `Daily briefing covering ${topics.join(', ')}`,
      prompt: prompt.trim() || `Research and synthesize comprehensive intelligence for: ${topics.join(', ')}`,
      category,
      icon,
      interval,
      timeOfDay,
      scheduleLabel,
      topics: topics.length > 0 ? topics : ['Technology Updates'],
      useWebSearch,
      useMemory,
      outputStyle,
      modelId,
      enabled: true
    };
  };

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave(constructTaskPayload());
      onClose();
    } catch (err) {
      console.error('Failed to save schedule configuration:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunNowClick = async () => {
    if (!onTestRun) return;
    setIsTesting(true);
    try {
      await onTestRun(constructTaskPayload());
      onClose();
    } catch (err) {
      console.error('Failed test run:', err);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl overflow-hidden text-neutral-900 dark:text-neutral-100">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-neutral-200/70 dark:bg-neutral-800 flex items-center justify-center text-xl shadow-xs">
              {icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
                  {task ? 'Edit Scheduled Task' : `Set up: ${title || 'Scheduled Routine'}`}
                </h2>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  AI Grounded
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Configure your exact topics, recurrence, and AI brain preferences.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <form onSubmit={handleSaveSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Section 1: Topics & Interests (Core Value) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                1. What topics do you want to track?
              </label>
              <span className="text-[11px] text-neutral-400">
                {topics.length} topic{topics.length === 1 ? '' : 's'} selected
              </span>
            </div>
            
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              DEDSEC will research, filter web telemetry, and synthesize findings specifically covering these subjects.
            </p>

            {/* Active Selected Topics Chips */}
            <div className="flex flex-wrap gap-1.5 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800 min-h-[52px]">
              {topics.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 shadow-2xs group"
                >
                  <span>{t}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTopic(t)}
                    className="text-neutral-400 hover:text-rose-500 cursor-pointer ml-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {topics.length === 0 && (
                <span className="text-xs text-neutral-400 italic py-1">
                  No specific topics added yet. Add a custom topic below or click suggested tags.
                </span>
              )}
            </div>

            {/* Add Custom Topic Input */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newTopicInput}
                onChange={(e) => setNewTopicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTopic();
                  }
                }}
                placeholder="Type a topic (e.g. DeepSeek R1, Solana, Zero-Days) and press Enter..."
                className="flex-1 px-4 py-2 text-xs rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)] placeholder-neutral-400"
              />
              <button
                type="button"
                onClick={handleAddTopic}
                className="px-3.5 py-2 rounded-xl bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Topic
              </button>
            </div>

            {/* Suggested Topic Chips */}
            {topicSuggestions.length > 0 && (
              <div className="pt-1">
                <div className="text-[11px] font-medium text-neutral-400 mb-1.5">Suggested for {title || 'this routine'}:</div>
                <div className="flex flex-wrap gap-1.5">
                  {topicSuggestions.map((s) => {
                    const isSelected = topics.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleToggleSuggestedTopic(s)}
                        className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)] font-semibold'
                            : 'bg-neutral-100 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700/60 text-neutral-600 dark:text-neutral-400 hover:border-neutral-400'
                        }`}
                      >
                        {isSelected ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Recurrence & Delivery Schedule */}
          <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              2. Delivery Schedule & Frequency
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1">Recurrence</label>
                <select
                  value={interval}
                  onChange={(e) => handleIntervalChange(e.target.value as any)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)] cursor-pointer"
                >
                  <option value="daily">Every day</option>
                  <option value="hourly">Every hour</option>
                  <option value="weekly">Weekly</option>
                  <option value="custom">Custom interval</option>
                </select>
              </div>

              {interval !== 'hourly' && (
                <div>
                  <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1">Time of Day</label>
                  <input
                    type="time"
                    value={timeOfDay}
                    onChange={(e) => handleTimeChange(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]"
                  />
                </div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Scheduled Trigger:</span>
              <span className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-500" />
                {scheduleLabel}
              </span>
            </div>
          </div>

          {/* Section 3: AI Brain & Grounding Options */}
          <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              3. AI Brain & Grounding Sources
            </label>

            {/* Model Selection */}
            <div>
              <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1">Neural Engine / Model</label>
              <select
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)] cursor-pointer font-medium"
              >
                <option value="auto-agent">⚡ Auto (Intelligent Routing)</option>
                {models.filter(m => m.isAvailable).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.providerName ? `${m.providerName} • ` : ''}{m.displayName || m.id}
                  </option>
                ))}
              </select>
            </div>

            {/* Brain Context Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Memory Ledger Grounding */}
              <label className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/60 hover:bg-neutral-100/70 dark:hover:bg-neutral-800/60 transition-colors flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useMemory}
                  onChange={(e) => setUseMemory(e.target.checked)}
                  className="mt-0.5 rounded text-[var(--accent-primary)] focus:ring-0 cursor-pointer"
                />
                <div className="text-xs">
                  <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1">
                    <Brain className="w-3.5 h-3.5 text-purple-500" />
                    Memory Ledger (Brain)
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Infuse your saved developer profile, projects, and coding preferences.
                  </p>
                </div>
              </label>

              {/* Real-time Web Search Grounding */}
              <label className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/60 hover:bg-neutral-100/70 dark:hover:bg-neutral-800/60 transition-colors flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useWebSearch}
                  onChange={(e) => setUseWebSearch(e.target.checked)}
                  className="mt-0.5 rounded text-[var(--accent-primary)] focus:ring-0 cursor-pointer"
                />
                <div className="text-xs">
                  <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-sky-500" />
                    Live Web Grounding
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Fetch real-time breaking developments and CVE advisories before compiling.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Section 4: Advanced Prompt / Directive (Collapsible) */}
          <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setShowPromptDetails(!showPromptDetails)}
              className="w-full flex items-center justify-between text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer py-1"
            >
              <span>Advanced: View & Fine-Tune Prompt Directive</span>
              {showPromptDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showPromptDetails && (
              <div className="space-y-2 pt-1 animate-in fade-in">
                <textarea
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Custom AI instructions..."
                  className="w-full p-3 text-xs font-mono rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]"
                />
                <p className="text-[11px] text-neutral-400">
                  You can edit the exact instructions the model follows when scheduled.
                </p>
              </div>
            )}
          </div>
        </form>

        {/* Modal Action Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onTestRun && (
              <button
                type="button"
                disabled={isTesting || isSaving}
                onClick={handleRunNowClick}
                className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-neutral-200/90 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isTesting ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" />}
                {isTesting ? 'Running AI...' : 'Test Run with AI Brain'}
              </button>
            )}

            <button
              type="button"
              disabled={isSaving || isTesting}
              onClick={handleSaveSubmit}
              className="flex-1 sm:flex-initial px-5 py-2 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-xs font-semibold text-[var(--accent-btn-text)] shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {task ? 'Save Changes' : 'Save & Activate Schedule'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
