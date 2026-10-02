'use client';

import React, { useState, useEffect } from 'react';
import {
  Clock,
  Plus,
  Mic,
  MicOff,
  ArrowUp,
  Filter,
  Check,
  Play,
  RotateCw,
  Trash2,
  ChevronDown,
  ChevronUp,
  Calendar,
  Sparkles,
  Shield,
  FileText,
  AlertCircle,
  Eye,
  X,
  ExternalLink,
  Edit3,
  Brain,
  Globe,
  Tag
} from 'lucide-react';
import { ScheduledTask, ScheduledPreset, ModelRecord } from '@/lib/types';
import { ScheduleConfigModal } from './ScheduleConfigModal';

interface ScheduledViewProps {
  onBackToChat?: () => void;
  onOpenTaskInChat?: (taskTitle: string, result: string) => void;
  activeModelId?: string;
  models?: ModelRecord[];
}

const PRESET_TEMPLATES: ScheduledPreset[] = [
  {
    id: 'preset-daily-brief',
    title: 'Daily brief',
    description: 'Personalized daily briefing with updates about the topics that I care about most',
    prompt: 'Synthesize a high-impact daily briefing highlighting top advancements in AI, cybersecurity alerts, open-source innovations, and tech ecosystem developments today.',
    category: 'brief',
    icon: '🌅',
    defaultSchedule: 'Every day at 9:00 AM',
    interval: 'daily',
    defaultTopics: ['AI & LLM Breakthroughs', 'Cybersecurity & Zero-Days', 'Tech Stocks & Crypto', 'Open Source Tools'],
    placeholderTopics: 'e.g. AI models, cybersecurity zero-days, tech stocks, robotics',
    topicSuggestions: ['AI & LLMs', 'Cybersecurity', 'Open Source', 'Crypto Markets', 'Quantum Computing', 'Silicon & GPUs']
  },
  {
    id: 'preset-email-monitor',
    title: 'Email monitor',
    description: 'Scan my emails and let me know anything that needs my attention',
    prompt: 'Review incoming developer communications, priority triage alerts, repository notices, and summarize urgent items requiring action.',
    category: 'monitor',
    icon: '📬',
    defaultSchedule: 'Every 1 hour',
    interval: 'hourly',
    defaultTopics: ['Urgent Server Alerts', 'GitHub PRs & Issues', 'Client Communications', 'Billing & Cloud Invoices'],
    placeholderTopics: 'e.g. server down alerts, client contracts, GitHub notifications',
    topicSuggestions: ['Server Outages', 'GitHub PRs', 'Client Contracts', 'Cloud Billing', 'Security Vulnerabilities']
  },
  {
    id: 'preset-weekend-read',
    title: 'Weekend long read',
    description: 'Every Saturday, find me an exceptional recent long read based on my interests',
    prompt: 'Discover and curate an exceptional, comprehensive long-form technical article or systems engineering paper on computer architecture, distributed models, or language runtimes.',
    category: 'reading',
    icon: '📖',
    defaultSchedule: 'Every Saturday',
    interval: 'weekly',
    defaultTopics: ['Distributed Systems', 'Neural Network Architecture', 'Compiler Design', 'Philosophy of Mind'],
    placeholderTopics: 'e.g. computer architecture, distributed databases, philosophy of computing',
    topicSuggestions: ['Distributed Databases', 'Compiler Design', 'Neural Architectures', 'Operating Systems', 'AI Alignment']
  },
  {
    id: 'preset-sale-monitor',
    title: 'Sale monitor',
    description: 'Watch my favorite stores and let me know when there\'s a good sale',
    prompt: 'Monitor active price drops, developer hardware discounts, GPU cloud pricing changes, and tech hardware deals.',
    category: 'monitor',
    icon: '🏷️',
    defaultSchedule: 'Every day at 12:00 PM',
    interval: 'daily',
    defaultTopics: ['GPU RTX 4090 / 5090', 'AWS & Modal Cloud Credits', 'Mechanical Keyboards', 'Developer Tech Deals'],
    placeholderTopics: 'e.g. RTX 5090, developer keyboards, cloud discounts',
    topicSuggestions: ['NVIDIA GPUs', 'Mechanical Keyboards', 'Cloud GPU Providers', 'Developer Monitors', 'SSD Storage Deals']
  },
  {
    id: 'preset-concert-alerts',
    title: 'Concert alerts',
    description: 'Let me know when artists I like announce concerts near me',
    prompt: 'Check tour schedules, local performance listings, developer conferences, and music events.',
    category: 'alerts',
    icon: '🎵',
    defaultSchedule: 'Every Monday',
    interval: 'weekly',
    defaultTopics: ['Electronic & Synthwave Tours', 'Tech Conferences & Hackathons', 'Local Indie Shows'],
    placeholderTopics: 'e.g. Electronic festivals, Tech Hackathons, Indie bands',
    topicSuggestions: ['Electronic / Synthwave', 'Tech Hackathons', 'Rock & Indie', 'Classical / Orchestral', 'Developer Summits']
  },
  {
    id: 'preset-weekend-ideas',
    title: 'Weekend ideas',
    description: 'Every Thursday, send me ideas for things to do nearby this weekend',
    prompt: 'Suggest 5 engaging, high-creativity weekend activities, coding experiments, hackathons, and local technology explorations.',
    category: 'alerts',
    icon: '🎉',
    defaultSchedule: 'Every Thursday',
    interval: 'weekly',
    defaultTopics: ['Weekend Coding Hackathons', 'Local Tech Meetups', 'Outdoor Hiking & Trails', 'Astronomy & Science Exhibitions'],
    placeholderTopics: 'e.g. hackathons, local hiking trails, museum exhibitions',
    topicSuggestions: ['Coding Hackathons', 'Outdoor Trails', 'Tech Meetups', 'Museum Exhibitions', 'Maker Faires']
  },
  {
    id: 'preset-cve-monitor',
    title: 'Cyber threat & CVE monitor',
    description: 'Live CVE feeds & zero-day vulnerability alerts for active tech stack',
    prompt: 'Check recent vulnerability disclosures, CISA Known Exploited Vulnerabilities (KEV), and critical CVEs affecting Linux, Node.js, Python, and cloud infrastructure.',
    category: 'security',
    icon: '🛡️',
    defaultSchedule: 'Every 6 hours',
    interval: 'hourly',
    defaultTopics: ['Linux Kernel CVEs', 'Node.js / Next.js Advisories', 'Active Directory Exploits', 'Cloud Infrastructure Security'],
    placeholderTopics: 'e.g. Linux CVEs, Next.js zero-days, Active Directory, AWS security',
    topicSuggestions: ['Linux Kernel CVEs', 'Next.js Advisories', 'Active Directory', 'Container Security', 'Cloudflare Exploits']
  }
];

export const ScheduledView: React.FC<ScheduledViewProps> = ({
  onBackToChat,
  onOpenTaskInChat,
  activeModelId,
  models = []
}) => {
  const [tasks, setTasks] = useState<ScheduledTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterActiveOnly, setFilterActiveOnly] = useState(false);
  const [isRecommendedOpen, setIsRecommendedOpen] = useState(true);
  const [inputSchedule, setInputSchedule] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [runningTaskId, setRunningTaskId] = useState<string | null>(null);
  const [viewingReportTask, setViewingReportTask] = useState<ScheduledTask | null>(null);
  
  // Interactive Configuration Modal state
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [configPreset, setConfigPreset] = useState<ScheduledPreset | null>(null);
  const [configTask, setConfigTask] = useState<ScheduledTask | null>(null);
  const [isParsingInput, setIsParsingInput] = useState(false);

  // Load tasks from API
  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/scheduled');
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
      }
    } catch (err) {
      console.error('Failed to fetch scheduled tasks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleToggleTask = async (id: string, currentEnabled: boolean) => {
    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, enabled: !currentEnabled } : t))
    );

    try {
      await fetch('/api/scheduled', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle', id, enabled: !currentEnabled })
      });
    } catch (err) {
      console.error('Failed to toggle task:', err);
      fetchTasks();
    }
  };

  const handleDeleteTask = async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await fetch(`/api/scheduled?id=${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.error('Failed to delete task:', err);
      fetchTasks();
    }
  };

  // Autonomous Run execution
  const handleRunTask = async (task: ScheduledTask) => {
    setRunningTaskId(task.id);
    try {
      const res = await fetch('/api/scheduled', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run', taskId: task.id, modelId: activeModelId })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.task) {
          setTasks((prev) => prev.map((t) => (t.id === task.id ? data.task : t)));
          setViewingReportTask(data.task);
        }
      } else {
        console.error('Run failed with status:', res.status);
      }
    } catch (err) {
      console.error('Failed to run task:', err);
    } finally {
      setRunningTaskId(null);
    }
  };

  // Open configuration modal for a preset
  const handleOpenPresetConfig = (preset: ScheduledPreset) => {
    const existing = tasks.find(t => t.title.toLowerCase() === preset.title.toLowerCase());
    if (existing) {
      setConfigTask(existing);
      setConfigPreset(null);
    } else {
      setConfigPreset(preset);
      setConfigTask(null);
    }
    setConfigModalOpen(true);
  };

  // Open configuration modal for an existing task
  const handleEditTask = (task: ScheduledTask) => {
    setConfigTask(task);
    setConfigPreset(null);
    setConfigModalOpen(true);
  };

  // Save task from configuration modal
  const handleSaveConfig = async (taskData: Partial<ScheduledTask> & { title: string }) => {
    try {
      const res = await fetch('/api/scheduled', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: taskData })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.task) {
          setTasks((prev) => {
            const exists = prev.some(t => t.id === data.task.id);
            if (exists) {
              return prev.map(t => (t.id === data.task.id ? data.task : t));
            }
            return [data.task, ...prev];
          });
        }
      }
    } catch (err) {
      console.error('Failed to save task configuration:', err);
    }
  };

  // Test run from configuration modal
  const handleTestRunFromConfig = async (taskData: Partial<ScheduledTask> & { title: string }) => {
    try {
      // First save to obtain ID
      const res = await fetch('/api/scheduled', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: taskData })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.task) {
          setTasks((prev) => {
            const exists = prev.some(t => t.id === data.task.id);
            if (exists) {
              return prev.map(t => (t.id === data.task.id ? data.task : t));
            }
            return [data.task, ...prev];
          });
          // Now execute run
          await handleRunTask(data.task);
        }
      }
    } catch (err) {
      console.error('Failed test run:', err);
    }
  };

  // Submit natural language schedule from top bar
  const handleInputScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const promptText = inputSchedule.trim();
    if (!promptText) return;

    setIsParsingInput(true);
    try {
      const res = await fetch('/api/scheduled', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'parse_prompt', prompt: promptText })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.parsed) {
          setConfigTask({
            id: `task-${Date.now()}`,
            title: data.parsed.title,
            description: data.parsed.description || promptText,
            prompt: data.parsed.prompt || promptText,
            category: 'custom',
            icon: '⚡',
            interval: data.parsed.interval || 'daily',
            scheduleLabel: data.parsed.scheduleLabel || 'Every day at 9:00 AM',
            timeOfDay: data.parsed.timeOfDay || '09:00',
            topics: data.parsed.topics || ['Technology', 'AI'],
            useWebSearch: true,
            useMemory: true,
            outputStyle: 'executive_summary',
            enabled: true,
            executionCount: 0,
            notifyOnRun: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          setConfigPreset(null);
          setConfigModalOpen(true);
          setInputSchedule('');
        }
      }
    } catch (err) {
      console.error('Failed to parse schedule prompt:', err);
    } finally {
      setIsParsingInput(false);
    }
  };

  // Speech-to-Text Dictation
  const handleToggleVoiceDictation = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputSchedule((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognition.start();
    } catch (err) {
      console.error('Speech recognition error:', err);
      setIsListening(false);
    }
  };

  const filteredTasks = filterActiveOnly ? tasks.filter((t) => t.enabled) : tasks;
  const activeCount = tasks.filter((t) => t.enabled).length;

  return (
    <div className="h-full flex flex-col overflow-y-auto bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 font-sans select-text">
      <div className="max-w-4xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        
        {/* 1. Header Section Matching Image 1 */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-900 dark:text-white">
              Scheduled
            </h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Ask DEDSEC to schedule tasks, set reminders, or monitor for updates with AI brain intelligence.
            </p>
          </div>

          {/* Top-Right Active Filter Pill */}
          <button
            onClick={() => setFilterActiveOnly(!filterActiveOnly)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all flex items-center gap-2 cursor-pointer shadow-2xs shrink-0 ${
              filterActiveOnly
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-black border-transparent shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800/80 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Active</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              filterActiveOnly
                ? 'bg-white/20 dark:bg-black/20 text-current'
                : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
            }`}>
              {activeCount}
            </span>
          </button>
        </div>

        {/* 2. Quick Schedule Bar Matching Image 1 */}
        <form onSubmit={handleInputScheduleSubmit} className="relative w-full">
          <div className="flex items-center w-full px-4 py-3 rounded-2xl bg-neutral-100/90 dark:bg-[#1e1e1e] border border-neutral-200 dark:border-neutral-800/80 shadow-xs focus-within:border-neutral-400 dark:focus-within:border-neutral-600 focus-within:ring-2 focus-within:ring-neutral-200/50 dark:focus-within:ring-neutral-800 transition-all">
            <Plus className="w-5 h-5 text-neutral-400 shrink-0 mr-3" />
            <input
              type="text"
              value={inputSchedule}
              onChange={(e) => setInputSchedule(e.target.value)}
              placeholder="Schedule a task (e.g. Every day at 9am check crypto and AI news)"
              className="w-full bg-transparent text-sm text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-500 focus:outline-none"
            />
            
            <div className="flex items-center gap-1.5 shrink-0 ml-2">
              <button
                type="button"
                onClick={handleToggleVoiceDictation}
                title="Voice dictation"
                className={`p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer ${
                  isListening ? 'text-rose-500 animate-pulse bg-rose-500/10' : ''
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4 text-rose-500" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="submit"
                disabled={!inputSchedule.trim() || isParsingInput}
                className="p-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black hover:opacity-90 transition-opacity disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              >
                {isParsingInput ? <RotateCw className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </form>

        {/* 3. Recommended Collapsible Accordion Matching Image 1 */}
        <div className="space-y-3">
          <button
            onClick={() => setIsRecommendedOpen(!isRecommendedOpen)}
            className="flex items-center gap-1.5 text-sm font-semibold text-neutral-800 dark:text-neutral-200 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer select-none"
          >
            <span>Recommended</span>
            {isRecommendedOpen ? (
              <ChevronUp className="w-4 h-4 text-neutral-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-400" />
            )}
          </button>

          {isRecommendedOpen && (
            <div className="divide-y divide-neutral-200/60 dark:divide-neutral-800/80 border border-neutral-200 dark:border-neutral-800/80 rounded-2xl overflow-hidden bg-white dark:bg-[#161616] shadow-xs">
              {PRESET_TEMPLATES.map((preset) => {
                const existingTask = tasks.find((t) => t.title.toLowerCase() === preset.title.toLowerCase());
                const isEnabled = existingTask?.enabled;

                return (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between p-4.5 hover:bg-neutral-50 dark:hover:bg-[#1c1c1c] transition-colors gap-4 group"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span className="text-2xl shrink-0 mt-0.5 select-none">{preset.icon}</span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {preset.title}
                          </h3>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700">
                            {preset.defaultSchedule}
                          </span>
                          {isEnabled && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                          {preset.description}
                        </p>

                        {/* Preset Default Topics Pills */}
                        {preset.defaultTopics && (
                          <div className="flex items-center gap-1.5 flex-wrap pt-1">
                            <span className="text-[10px] text-neutral-400 font-medium">Tracks:</span>
                            {preset.defaultTopics.slice(0, 3).map((topic) => (
                              <span
                                key={topic}
                                className="text-[10px] px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 border border-neutral-200/80 dark:border-neutral-700/80"
                              >
                                {topic}
                              </span>
                            ))}
                            {preset.defaultTopics.length > 3 && (
                              <span className="text-[10px] text-neutral-400">
                                +{preset.defaultTopics.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Setup / Configure Button */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleOpenPresetConfig(preset)}
                        className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                          isEnabled
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                        }`}
                        title={isEnabled ? 'Configure active schedule' : 'Set up schedule & topics'}
                      >
                        {isEnabled ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 4. Active & Configured Schedules List */}
        <div className="space-y-4 pt-4 border-t border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
              <span>Configured & Active Routines</span>
              <span className="text-xs font-normal text-neutral-400">
                ({filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'})
              </span>
            </h2>

            <button
              onClick={() => {
                setConfigTask(null);
                setConfigPreset(null);
                setConfigModalOpen(true);
              }}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Custom Routine
            </button>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-xs text-neutral-400 flex items-center justify-center gap-2">
              <RotateCw className="w-4 h-4 animate-spin" />
              Loading configured routines...
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 space-y-2">
              <Clock className="w-8 h-8 text-neutral-400 mx-auto stroke-[1.5]" />
              <div className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                {filterActiveOnly ? 'No active scheduled tasks' : 'No scheduled tasks configured yet'}
              </div>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Select a recommended preset above or type a prompt like &quot;Every day at 9am check crypto and AI news&quot; to begin.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {filteredTasks.map((t) => {
                const isRunning = runningTaskId === t.id;

                return (
                  <div
                    key={t.id}
                    className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800/90 bg-white dark:bg-[#161616] hover:border-neutral-300 dark:hover:border-neutral-700 transition-all shadow-xs space-y-3.5"
                  >
                    {/* Card Top Row */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span className="text-2xl shrink-0 mt-0.5 select-none">{t.icon || '⚡'}</span>
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                              {t.title}
                            </h3>
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700">
                              {t.scheduleLabel}
                            </span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                              t.enabled
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 border-neutral-200 dark:border-neutral-700'
                            }`}>
                              {t.enabled ? 'Active' : 'Paused'}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            {t.description}
                          </p>
                        </div>
                      </div>

                      {/* Enable/Pause Toggle Switch */}
                      <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                        <input
                          type="checkbox"
                          checked={t.enabled}
                          onChange={() => handleToggleTask(t.id, t.enabled)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-neutral-200 peer-focus:outline-none rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-neutral-600 peer-checked:bg-[var(--accent-primary)]"></div>
                      </label>
                    </div>

                    {/* Topics Badge Row */}
                    {Array.isArray(t.topics) && t.topics.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/70 dark:border-neutral-800/60">
                        <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
                          <Tag className="w-3 h-3 text-[var(--accent-primary)]" />
                          Topics:
                        </span>
                        {t.topics.map((topic) => (
                          <span
                            key={topic}
                            className="text-[11px] px-2.5 py-0.5 rounded-md bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 shadow-2xs font-medium"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Card Metadata & Grounding Badges */}
                    <div className="flex items-center gap-3 text-[11px] text-neutral-500 dark:text-neutral-400 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Brain className="w-3.5 h-3.5 text-purple-500" />
                        <span>{t.modelId ? t.modelId.replace('dedsec-', '') : 'Auto Agent'}</span>
                      </div>
                      {t.useMemory !== false && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                          Memory Grounded
                        </span>
                      )}
                      {t.useWebSearch !== false && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                          Live Web Grounded
                        </span>
                      )}
                      {t.lastRunAt && (
                        <span>
                          Last run: {new Date(t.lastRunAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({t.executionCount} runs)
                        </span>
                      )}
                    </div>

                    {/* Card Actions Bar */}
                    <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800/60 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        {/* Run Now Button */}
                        <button
                          onClick={() => handleRunTask(t)}
                          disabled={isRunning}
                          className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isRunning ? (
                            <RotateCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Play className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" />
                          )}
                          <span>{isRunning ? 'Synthesizing...' : 'Run Now with AI'}</span>
                        </button>

                        {/* View Latest Report Button */}
                        {t.lastRunResult && (
                          <button
                            onClick={() => setViewingReportTask(t)}
                            className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Report</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {/* Edit Schedule Button */}
                        <button
                          onClick={() => handleEditTask(t)}
                          className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                          title="Edit topics & schedule"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteTask(t.id)}
                          className="p-1.5 rounded-xl text-neutral-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Delete schedule"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* 5. Schedule Configuration Modal (Topics, Recurrence, Brain) */}
      <ScheduleConfigModal
        isOpen={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        preset={configPreset}
        task={configTask}
        models={models}
        activeModelId={activeModelId}
        onSave={handleSaveConfig}
        onTestRun={handleTestRunFromConfig}
      />

      {/* 6. Full AI Report Modal */}
      {viewingReportTask && viewingReportTask.lastRunResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-3xl max-h-[85vh] flex flex-col bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl overflow-hidden text-neutral-900 dark:text-neutral-100">
            {/* Report Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/50">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{viewingReportTask.icon || '📄'}</span>
                <div>
                  <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                    {viewingReportTask.title} — Intelligence Report
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>Generated: {new Date(viewingReportTask.lastRunAt || Date.now()).toLocaleString()}</span>
                    <span>•</span>
                    <span className="text-emerald-500 font-medium">Verified Live Intelligence</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setViewingReportTask(null)}
                className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Report Content */}
            <div className="flex-1 overflow-y-auto p-6 text-sm text-neutral-800 dark:text-neutral-200 space-y-4 leading-relaxed font-sans prose prose-neutral dark:prose-invert max-w-none">
              <div className="whitespace-pre-wrap">
                {viewingReportTask.lastRunResult}
              </div>
            </div>

            {/* Report Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/50">
              <button
                onClick={() => setViewingReportTask(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Close Report
              </button>

              {onOpenTaskInChat && (
                <button
                  onClick={() => {
                    const task = viewingReportTask;
                    setViewingReportTask(null);
                    onOpenTaskInChat(task.title, task.lastRunResult || '');
                  }}
                  className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-xs font-semibold text-[var(--accent-btn-text)] transition-opacity flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Discuss with AI in Chat</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
