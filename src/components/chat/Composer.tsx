'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Square,
  Paperclip,
  FileCode,
  X,
  Sparkles,
  AlertCircle,
  FolderOpen,
  Wrench,
  Cpu,
  Brain,
  Search,
  BookOpen,
  Check,
  SpellCheck,
  CheckCircle2,
  ChevronDown,
  Plug,
  Terminal,
  Calculator,
  Code,
  Mic,
  MicOff,
  Compass,
  FileText,
  Shield,
  ShieldAlert,
  Bug,
  Binary,
  Network,
  GitBranch,
  Zap,
  Folder,
  Database,
  ExternalLink,
  Activity,
  ChevronRight,
  HardDrive,
  Loader2
} from 'lucide-react';
import { SecurityScopeLevel } from '@/lib/types';
import { SkillsModal } from '../modals/SkillsModal';
import { VoiceAssistantModal } from '../modals/VoiceAssistantModal';
import { SecurityResearchModal } from '../modals/SecurityResearchModal';
import { CapabilitiesModal } from '../modals/CapabilitiesModal';
import { normalizeUserMessage } from '@/lib/context/spelling-normalizer';
import { PromptEnhancerModal } from './PromptEnhancerModal';
import { WebIcon } from '../ui/WebIcon';
import { DedsecBrand } from '../ui/DedsecBrand';

export interface AttachedMedia {
  name: string;
  size: number;
  type: string;
  previewUrl?: string;
  base64?: string;
}

export interface PopularPlugin {
  id: string;
  name: string;
  description: string;
  iconName: 'python' | 'github' | 'scraper' | 'terminal' | 'math';
  isEnabled: boolean;
}


interface ComposerProps {
  onSend: (
    text: string,
    options?: {
      webSearch: boolean;
      tools: boolean;
      thinkMode?: boolean;
      researchMode?: boolean;
      scope: SecurityScopeLevel;
      attachments?: AttachedMedia[];
      skills?: string[];
      plugins?: string[];
    }
  ) => void;
  onStop?: () => void;
  isStreaming: boolean;
  securityScope: SecurityScopeLevel;
  onScopeChange: (scope: SecurityScopeLevel) => void;
  supportsVision?: boolean;
  activeModelName?: string;
  activeModelDisplayName?: string;
  onOpenModelSelector?: () => void;
  onOpenModelsLibrary?: () => void;
}

export const Composer: React.FC<ComposerProps> = ({
  onSend,
  onStop,
  isStreaming,
  securityScope,
  onScopeChange,
  supportsVision = true,
  activeModelName = 'Active Model',
  activeModelDisplayName,
  onOpenModelSelector,
  onOpenModelsLibrary
}) => {
  const [input, setInput] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<AttachedMedia[]>([]);
  const [visionErrorModal, setVisionErrorModal] = useState<string | null>(null);

  // Tools menu states & Autonomous Agent Router
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const [capabilitiesTab, setCapabilitiesTab] = useState<'tools' | 'plugins' | 'skills'>('tools');
  const [autoAgentRouting, setAutoAgentRouting] = useState(true);
  const [webSearch, setWebSearch] = useState(false);
  const [thinkMode, setThinkMode] = useState(false);
  const [researchMode, setResearchMode] = useState(false);
  const [codeAnalysisMode, setCodeAnalysisMode] = useState(false);
  const [threatAnalysisMode, setThreatAnalysisMode] = useState(false);
  const [codeRunnerMode, setCodeRunnerMode] = useState(false);
  const [terminalRunnerMode, setTerminalRunnerMode] = useState(false);
  const [gitAnalysisMode, setGitAnalysisMode] = useState(false);
  const [apiTestingMode, setApiTestingMode] = useState(false);
  const [browserScraperMode, setBrowserScraperMode] = useState(false);
  const [memoryRecallMode, setMemoryRecallMode] = useState(false);

  // Prompt Modes (Lazy Prompt vs Enhanced Prompt RCTFC) & Spelling Normalizer
  const [autoSpellFix, setAutoSpellFix] = useState(true);
  const [isEnhancerModalOpen, setIsEnhancerModalOpen] = useState(false);
  const [typoNotice, setTypoNotice] = useState<{ count: number; fixes: string[] } | null>(null);

  // Skill category inferrer for compact ribbon display
  const getSkillCategoryName = (skillId: string): string => {
    const s = skillId.toLowerCase();
    if (s.includes('sec') || s.includes('hack') || s.includes('pentest') || s.includes('audit') || s.includes('exploit') || s.includes('cve') || s.includes('vuln') || s.includes('yara') || s.includes('sigma')) {
      return 'Security & Pentest';
    }
    if (s.includes('cloud') || s.includes('aws') || s.includes('azure') || s.includes('docker') || s.includes('k8s') || s.includes('deploy') || s.includes('ci')) {
      return 'Cloud & DevOps';
    }
    if (s.includes('agent') || s.includes('prompt') || s.includes('llm') || s.includes('gpt') || s.includes('claude')) {
      return 'AI & Agents';
    }
    if (s.includes('search') || s.includes('research') || s.includes('scrape') || s.includes('web') || s.includes('crawl')) {
      return 'Web & Research';
    }
    if (s.includes('vision') || s.includes('image') || s.includes('ocr') || s.includes('draw')) {
      return 'Vision & Media';
    }
    return 'Coding & Dev';
  };

  // Security Research & Website Explorer Modal state
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [securityModalTab, setSecurityModalTab] = useState<'search' | 'website' | 'files' | 'knowledge'>('website');
  const [securityModalTopic, setSecurityModalTopic] = useState('');
  const [securityModalUrl, setSecurityModalUrl] = useState('');

  const openSecurityToolModal = (
    tab: 'search' | 'website' | 'files' | 'knowledge',
    topic: string = '',
    url: string = ''
  ) => {
    setSecurityModalTab(tab);
    setSecurityModalTopic(topic);
    setSecurityModalUrl(url);
    setIsSecurityModalOpen(true);
    setIsToolsMenuOpen(false);
  };

  const handleStartResearch = (config: {
    mode: string;
    sourceUrl: string;
    researchTopic: string;
    strategy: 'BFS' | 'DFS' | 'SMART';
    maxDepth: number;
    maxPages: number;
    sameDomainOnly: boolean;
    followExternalLinks: boolean;
    saveKnowledge: boolean;
  }) => {
    setIsSecurityModalOpen(false);
    const commandHeader = config.mode === 'website'
      ? `[Website Explorer: ${config.strategy}] Target: ${config.sourceUrl} | Topic: ${config.researchTopic || 'Site Exploration'} | Max Depth: ${config.maxDepth} | Max Pages: ${config.maxPages}`
      : `[Security Research: ${config.mode.toUpperCase()}] Target/Topic: ${config.researchTopic || config.sourceUrl} | Strategy: ${config.strategy} | Save Knowledge: ${config.saveKnowledge ? 'YES' : 'NO'}`;
    
    setInput(commandHeader);
    setWebSearch(true);
    setResearchMode(true);
  };

  const [plugins, setPlugins] = useState<PopularPlugin[]>([
    {
      id: 'python-sandbox',
      name: 'Python Sandbox',
      description: 'Execute Python scripts in real-time with numpy & matplotlib',
      iconName: 'python',
      isEnabled: false
    },
    {
      id: 'github-explorer',
      name: 'GitHub Explorer',
      description: 'Search & review code repositories, commits & issues',
      iconName: 'github',
      isEnabled: false
    },
    {
      id: 'web-scraper',
      name: 'Web Scraper',
      description: 'Extract and parse structured markdown from any URL',
      iconName: 'scraper',
      isEnabled: false
    },
    {
      id: 'terminal-exec',
      name: 'Terminal Runner',
      description: 'Execute local shell commands in workspace sandbox',
      iconName: 'terminal',
      isEnabled: false
    },
    {
      id: 'math-solver',
      name: 'Wolfram & Math Solver',
      description: 'Symbolic algebra, calculus and high-precision calculations',
      iconName: 'math',
      isEnabled: false
    }
  ]);

  // Skills modal and state
  const [isSkillsModalOpen, setIsSkillsModalOpen] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  // In-Composer Plugins Popover state
  const [isPluginsPopoverOpen, setIsPluginsPopoverOpen] = useState(false);
  const [pluginFilter, setPluginFilter] = useState('');
  const pluginsPopoverRef = useRef<HTMLDivElement>(null);

  // Close popovers on click outside or Escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (pluginsPopoverRef.current && !pluginsPopoverRef.current.contains(e.target as Node)) {
        setIsPluginsPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPluginsPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const filteredPlugins = React.useMemo(() => {
    if (!pluginFilter.trim()) return plugins;
    const q = pluginFilter.toLowerCase();
    return plugins.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }, [plugins, pluginFilter]);

  const renderPluginIcon = (iconName: PopularPlugin['iconName']) => {
    switch (iconName) {
      case 'python':
        return <Code className="w-3.5 h-3.5" />;
      case 'github':
        return <GitBranch className="w-3.5 h-3.5" />;
      case 'scraper':
        return <WebIcon className="w-3.5 h-3.5" />;
      case 'terminal':
        return <Terminal className="w-3.5 h-3.5" />;
      case 'math':
        return <Calculator className="w-3.5 h-3.5" />;
      default:
        return <Plug className="w-3.5 h-3.5" />;
    }
  };


  // Voice & Speech recognition state
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const isListeningRef = useRef<boolean>(false);
  const isRecordingAudioRef = useRef<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const recognitionRef = useRef<any>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const baseInputRef = useRef<string>('');
  const [micNotice, setMicNotice] = useState<string | null>(null);

  // Stop listening on unmount
  useEffect(() => {
    return () => {
      isListeningRef.current = false;
      isRecordingAudioRef.current = false;
      try {
        recognitionRef.current?.abort();
      } catch {}
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {}
    };
  }, []);

  const startAudioRecorder = async () => {
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicNotice('Audio recording not supported in this browser.');
      setTimeout(() => setMicNotice(null), 4000);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 200) {
          setIsListening(false);
          isListeningRef.current = false;
          isRecordingAudioRef.current = false;
          return;
        }

        setIsTranscribing(true);
        setMicNotice('Transcribing with AI Whisper neural model...');
        try {
          const fd = new FormData();
          fd.append('file', blob, 'audio.webm');
          const res = await fetch('/api/voice/transcribe', {
            method: 'POST',
            body: fd
          });
          const data = await res.json();
          if (data.text) {
            setInput((prev) => {
              const cleaned = (prev ? prev.trim() + ' ' : '') + data.text.trim();
              return cleaned;
            });
            setMicNotice('Voice transcribed successfully!');
            setTimeout(() => setMicNotice(null), 2500);
          } else if (data.error) {
            setMicNotice(`Whisper: ${data.error}`);
            setTimeout(() => setMicNotice(null), 6000);
          }
        } catch (err: any) {
          setMicNotice('Transcription request failed.');
          setTimeout(() => setMicNotice(null), 4000);
        } finally {
          setIsTranscribing(false);
          setIsListening(false);
          isListeningRef.current = false;
          isRecordingAudioRef.current = false;
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      isRecordingAudioRef.current = true;
      setIsListening(true);
      isListeningRef.current = true;
      setMicNotice('Recording voice (AI Whisper Mode)... speak now, click mic when done');
    } catch (err: any) {
      console.warn('Audio recorder initialization notice:', err);
      setIsListening(false);
      isListeningRef.current = false;
      isRecordingAudioRef.current = false;
      setMicNotice('Microphone access blocked. Click lock icon in address bar to allow.');
      setTimeout(() => setMicNotice(null), 5000);
    }
  };

  const handleToggleMic = () => {
    // If currently recording via MediaRecorder fallback, stop it to transcribe
    if (isRecordingAudioRef.current && mediaRecorderRef.current) {
      try {
        if (mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {}
      isRecordingAudioRef.current = false;
      return;
    }

    // If currently listening via SpeechRecognition, stop it
    if (isListeningRef.current) {
      isListeningRef.current = false;
      setIsListening(false);
      try {
        recognitionRef.current?.stop();
      } catch {}
      return;
    }

    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      // Direct fallback to AI Whisper audio recorder
      startAudioRecorder();
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = typeof navigator !== 'undefined' ? (navigator.language || 'en-US') : 'en-US';

      baseInputRef.current = input;
      isListeningRef.current = true;

      recognition.onstart = () => {
        setIsListening(true);
        setMicNotice('Microphone active. Speak naturally...');
        setTimeout(() => setMicNotice(null), 2500);
      };

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            finalTranscript += res[0].transcript + ' ';
          } else {
            interimTranscript += res[0].transcript;
          }
        }
        const base = baseInputRef.current ? baseInputRef.current.trim() + ' ' : '';
        const combined = (base + finalTranscript + interimTranscript).replace(/\s+/g, ' ');
        setInput(combined);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition notice:', event.error);
        if (event.error === 'not-allowed') {
          isListeningRef.current = false;
          setIsListening(false);
          setMicNotice('Microphone permission blocked. Click the lock icon in your address bar to allow.');
          setTimeout(() => setMicNotice(null), 5000);
        } else if (event.error === 'network') {
          // Seamless auto-switch to AI Whisper audio recorder when Google cloud speech network fails
          console.info('SpeechRecognition network unreachable. Activating AI Whisper Audio Recorder fallback...');
          isListeningRef.current = false;
          setIsListening(false);
          try {
            recognition.abort();
          } catch {}
          startAudioRecorder();
        } else if (event.error !== 'no-speech') {
          setMicNotice(`Dictation: ${event.error}`);
          setTimeout(() => setMicNotice(null), 3000);
        }
      };

      recognition.onend = () => {
        // If user is still marked as listening and NOT recording via audio fallback, restart
        if (isListeningRef.current && !isRecordingAudioRef.current) {
          try {
            recognition.start();
            return;
          } catch {
            isListeningRef.current = false;
            setIsListening(false);
          }
        } else if (!isRecordingAudioRef.current) {
          setIsListening(false);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch (err) {
      console.warn('Speech recognition start failed, trying Whisper fallback:', err);
      startAudioRecorder();
    }
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);


  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
  };

  // Support clipboard paste for images (e.g. Snipping Tool screenshots)
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          if (!supportsVision) {
            e.preventDefault();
            setVisionErrorModal(
              `The active model (${activeModelName}) does not have a multimodal vision projector (mmproj) loaded. Image analysis is not supported. Please download or enable the mmproj vision projector file in the Models Library, or switch to a vision-capable model.`
            );
            return;
          }
          addFile(file);
        }
      }
    }
  };

  const addFile = (file: File) => {
    const isImage = file.type.startsWith('image/');

    // Enforce vision check
    if (isImage && !supportsVision) {
      setVisionErrorModal(
        `The active model (${activeModelName}) does not have vision capabilities or is missing the mmproj multimodal projector file. Only PDF, text, and code documents can be attached.`
      );
      return;
    }

    const previewUrl = isImage ? URL.createObjectURL(file) : undefined;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = typeof reader.result === 'string' ? reader.result : undefined;
      setAttachedFiles((prev) => [
        ...prev,
        {
          name: file.name || `image_${Date.now()}.png`,
          size: file.size,
          type: file.type,
          previewUrl,
          base64
        }
      ]);
    };
    if (isImage) {
      reader.readAsDataURL(file);
    } else {
      setAttachedFiles((prev) => [
        ...prev,
        {
          name: file.name,
          size: file.size,
          type: file.type
        }
      ]);
    }
  };

  const executeSend = (text: string) => {
    let textToSend = text.trim();

    // Auto-fix spelling mistakes if enabled
    if (autoSpellFix && textToSend) {
      const norm = normalizeUserMessage(textToSend);
      if (norm.wasModified) {
        textToSend = norm.normalized;
        const fixDetails = norm.fixes.map((f) => `${f.original} → ${f.corrected}`);
        setTypoNotice({
          count: norm.fixes.length,
          fixes: fixDetails
        });
        setTimeout(() => setTypoNotice(null), 5000);
      }
    }

    if (attachedFiles.length > 0) {
      const fileHeaders = attachedFiles.map((f) => `[Attachment: ${f.name}]`).join(' ');
      textToSend = textToSend ? `${fileHeaders}\n\n${textToSend}` : fileHeaders;
    }

    // Pass active tools, plugins and skills
    const activePluginIds = plugins.filter((p) => p.isEnabled).map((p) => p.id);
    const combinedPlugins = Array.from(new Set([
      ...activePluginIds,
      ...(codeRunnerMode ? ['python-sandbox'] : []),
      ...(terminalRunnerMode ? ['terminal-exec'] : []),
      ...(browserScraperMode ? ['web-scraper'] : []),
      ...(gitAnalysisMode ? ['github-explorer'] : [])
    ]));

    onSend(textToSend, {
      webSearch: Boolean(webSearch),
      tools: autoAgentRouting || webSearch || thinkMode || researchMode || codeAnalysisMode || threatAnalysisMode || codeRunnerMode || terminalRunnerMode || gitAnalysisMode || apiTestingMode || browserScraperMode || memoryRecallMode || combinedPlugins.length > 0,
      thinkMode,
      researchMode,
      scope: securityScope,
      attachments: attachedFiles,
      skills: selectedSkills,
      plugins: combinedPlugins
    });

    setInput('');
    setAttachedFiles([]);
  };

  const handleSubmit = () => {
    if (!input.trim() && attachedFiles.length === 0) return;
    if (isStreaming) return;

    executeSend(input);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach((file) => addFile(file));
      e.target.value = '';
    }
  };

  const removeAttachment = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleSkill = (skillId: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skillId) ? prev.filter((s) => s !== skillId) : [...prev, skillId]
    );
  };

  const togglePlugin = (pluginId: string) => {
    setPlugins((prev) =>
      prev.map((p) => (p.id === pluginId ? { ...p, isEnabled: !p.isEnabled } : p))
    );
  };

  const activeToolsCount =
    (autoAgentRouting ? 1 : 0) +
    (webSearch ? 1 : 0) +
    (thinkMode ? 1 : 0) +
    (researchMode ? 1 : 0) +
    (codeAnalysisMode ? 1 : 0) +
    (threatAnalysisMode ? 1 : 0) +
    (codeRunnerMode ? 1 : 0) +
    (terminalRunnerMode ? 1 : 0) +
    (gitAnalysisMode ? 1 : 0) +
    (apiTestingMode ? 1 : 0) +
    (browserScraperMode ? 1 : 0) +
    (memoryRecallMode ? 1 : 0);
  const activePluginsCount = plugins.filter((p) => p.isEnabled).length;
  const totalActiveCapabilities = activeToolsCount + activePluginsCount + selectedSkills.length;

  // Group selected skills by category to prevent ribbon overflow (e.g. "Coding & Dev 1+")
  const skillsByCategory = React.useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const sid of selectedSkills) {
      const cat = getSkillCategoryName(sid);
      if (!map[cat]) map[cat] = [];
      map[cat].push(sid);
    }
    return map;
  }, [selectedSkills]);

  return (
    <div className="p-3 sm:p-4 bg-white dark:bg-[#121212] border-t border-[#e5e5e5] dark:border-neutral-800 transition-colors relative">
      {/* Vision Model Missing Error Modal / Pop-up */}
      {visionErrorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-800 rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                  Multimodal Vision Required
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Image Attachment Blocked
                </p>
              </div>
            </div>

            <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed bg-[#fafafa] dark:bg-[#202020] p-3.5 rounded-2xl border border-[#e5e5e5] dark:border-neutral-800">
              {visionErrorModal}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setVisionErrorModal(null)}
                className="px-4 py-2 rounded-full text-xs font-medium text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
              >
                Dismiss
              </button>
              {onOpenModelsLibrary && (
                <button
                  onClick={() => {
                    setVisionErrorModal(null);
                    onOpenModelsLibrary();
                  }}
                  className="px-4 py-2 rounded-full text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Open Models Library</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-4xl lg:max-w-5xl mx-auto relative">
        {/* Active Skills & Tools Chips Ribbon */}
        {(selectedSkills.length > 0 || activeToolsCount > 0 || activePluginsCount > 0) && (
          <div className="flex items-center gap-1.5 mb-2 overflow-x-auto pb-1 text-xs select-none">
            {/* Grouped Skills Chips (format: "Coding & Dev 1+" if > 1, or single skill) */}
            {selectedSkills.length === 1 ? (
              <span
                key={selectedSkills[0]}
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)', borderColor: 'var(--accent-soft-border)' }}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.8 rounded-full border text-[11px] font-mono shadow-2xs"
              >
                <Sparkles className="w-2.5 h-2.5" style={{ color: 'var(--accent-primary)' }} />
                <span
                  onClick={() => setIsSkillsModalOpen(true)}
                  className="cursor-pointer hover:underline"
                >
                  {selectedSkills[0]}
                </span>
                <button
                  onClick={() => toggleSkill(selectedSkills[0])}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ) : selectedSkills.length > 1 ? (
              Object.entries(skillsByCategory).map(([catName, skillIds]) => (
                <span
                  key={catName}
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)', borderColor: 'var(--accent-soft-border)' }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.8 rounded-full border text-[11px] font-semibold shadow-2xs"
                  title={`Active ${catName} Skills (${skillIds.length}): ${skillIds.join(', ')}`}
                >
                  <Sparkles className="w-2.5 h-2.5" style={{ color: 'var(--accent-primary)' }} />
                  <span
                    onClick={() => setIsSkillsModalOpen(true)}
                    className="cursor-pointer hover:underline"
                  >
                    {skillIds.length > 1 ? `${catName} ${skillIds.length}+` : skillIds[0]}
                  </span>
                  <button
                    onClick={() => {
                      setSelectedSkills((prev) => prev.filter((id) => !skillIds.includes(id)));
                    }}
                    className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                    title={`Deselect ${catName} skills`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))
            ) : null}

            {/* Auto Agent Routing Chip */}
            {autoAgentRouting && (
              <span 
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)', borderColor: 'var(--accent-soft-border)' }}
                className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full border text-[11px] font-medium shadow-2xs"
              >
                <Zap className="w-2.5 h-2.5" style={{ color: 'var(--accent-primary)' }} />
                <span>Auto Tools Router</span>
                <button
                  onClick={() => setAutoAgentRouting(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Active Tool Chips */}
            {webSearch && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.8 rounded-full bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/80 text-[11px] font-medium shadow-2xs">
                <WebIcon className="w-3.5 h-3.5" />
                <span>Web Search</span>
                <button
                  onClick={() => setWebSearch(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {thinkMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/80 text-[11px] font-medium shadow-2xs">
                <Brain className="w-2.5 h-2.5 text-purple-600 dark:text-purple-400" />
                <span>Deep Think</span>
                <button
                  onClick={() => setThinkMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {researchMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 text-[11px] font-medium shadow-2xs">
                <BookOpen className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                <span>Deep Research</span>
                <button
                  onClick={() => setResearchMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {codeAnalysisMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/80 text-[11px] font-medium shadow-2xs">
                <Code className="w-2.5 h-2.5 text-purple-600 dark:text-purple-400" />
                <span>Code Analysis</span>
                <button
                  onClick={() => setCodeAnalysisMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {threatAnalysisMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 text-[11px] font-medium shadow-2xs">
                <ShieldAlert className="w-2.5 h-2.5 text-rose-600 dark:text-rose-400" />
                <span>Threat Analysis</span>
                <button
                  onClick={() => setThreatAnalysisMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {codeRunnerMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 text-[11px] font-medium shadow-2xs">
                <Zap className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                <span>Python Sandbox</span>
                <button
                  onClick={() => setCodeRunnerMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {terminalRunnerMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium shadow-2xs">
                <Terminal className="w-2.5 h-2.5 text-neutral-600 dark:text-neutral-400" />
                <span>Terminal Sandbox</span>
                <button
                  onClick={() => setTerminalRunnerMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {gitAnalysisMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium shadow-2xs">
                <GitBranch className="w-2.5 h-2.5 text-neutral-600 dark:text-neutral-400" />
                <span>Git Triage</span>
                <button
                  onClick={() => setGitAnalysisMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {apiTestingMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/80 text-[11px] font-medium shadow-2xs">
                <Cpu className="w-2.5 h-2.5 text-indigo-600 dark:text-indigo-400" />
                <span>API Testing</span>
                <button
                  onClick={() => setApiTestingMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {browserScraperMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/80 text-[11px] font-medium shadow-2xs">
                <WebIcon className="w-3.5 h-3.5" />
                <span>Web Scraper</span>
                <button
                  onClick={() => setBrowserScraperMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {memoryRecallMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 text-[11px] font-medium shadow-2xs">
                <HardDrive className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                <span>Memory Recall</span>
                <button
                  onClick={() => setMemoryRecallMode(false)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Active Plugins Chips */}
            {plugins.filter((p) => p.isEnabled).map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.8 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 text-[11px] font-medium shadow-2xs"
              >
                <Plug className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                <span
                  onClick={() => {
                    setIsPluginsPopoverOpen(true);
                  }}
                  className="cursor-pointer hover:underline"
                >
                  {p.name}
                </span>
                <button
                  onClick={() => togglePlugin(p.id)}
                  className="hover:text-rose-500 transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Attached Files & Image Previews Drawer (Claude style) */}
        {attachedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2.5 mb-2.5 p-2.5 bg-[#f9f9f9] dark:bg-[#1e1e1e] border border-[#e5e5e5] dark:border-neutral-800 rounded-2xl shadow-sm animate-in fade-in duration-200">
            {attachedFiles.map((f, i) => (
              <div
                key={i}
                className="relative group flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-white dark:bg-[#252525] border border-[#e5e5e5] dark:border-neutral-700 shadow-sm text-xs text-neutral-800 dark:text-neutral-200"
              >
                {f.previewUrl ? (
                  /* Image Thumbnail Preview */
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={f.previewUrl}
                      alt={f.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-500">
                    <FileCode className="w-4 h-4 text-blue-600" />
                  </div>
                )}

                <div className="flex flex-col min-w-0 pr-1">
                  <span className="max-w-[140px] truncate font-medium text-neutral-900">
                    {f.name}
                  </span>
                  <span className="text-[10px] text-neutral-500">
                    {Math.round(f.size / 1024)} KB
                  </span>
                </div>

                <button
                  onClick={() => removeAttachment(i)}
                  className="w-5 h-5 rounded-full bg-neutral-200 hover:bg-rose-500 hover:text-white flex items-center justify-center text-neutral-600 transition-colors cursor-pointer"
                  title="Remove file"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Auto-Corrected Spelling Notice Banner */}
        {typoNotice && (
          <div className="flex items-center justify-between gap-2 mb-2 px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 shadow-xs animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="flex items-center gap-2 flex-wrap">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-semibold">Auto-corrected {typoNotice.count} typo{typoNotice.count > 1 ? 's' : ''}:</span>
              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                {typoNotice.fixes.slice(0, 4).join(', ')}
                {typoNotice.fixes.length > 4 ? ` (+${typoNotice.fixes.length - 4} more)` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTypoNotice(null)}
              className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Voice Dictation Active / Status Banner */}
        {(isListening || micNotice) && (
          <div className="flex items-center justify-between gap-2 mb-2 px-3.5 py-1.5 rounded-2xl bg-cyan-950/70 border border-cyan-500/40 text-xs text-cyan-200 shadow-sm animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
              </span>
              <span className="font-semibold">{isListening ? 'Dictation Active:' : 'Microphone:'}</span>
              <span className="text-zinc-300 text-[11px]">{micNotice || 'Listening for speech... click mic again to stop'}</span>
            </div>
            {isListening && (
              <button
                type="button"
                onClick={handleToggleMic}
                className="text-xs px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/40 transition cursor-pointer"
              >
                Stop
              </button>
            )}
          </div>
        )}

        {/* Floating Capsule Frame (Clean ChatGPT Style) */}
        <div className="relative rounded-3xl border border-[#d9d9d9] dark:border-neutral-700/80 bg-[#f4f4f4] dark:bg-[#1e1e1e] focus-within:bg-white dark:focus-within:bg-[#181818] focus-within:border-neutral-400 dark:focus-within:border-neutral-600 focus-within:shadow-md transition-all shadow-sm">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            rows={1}
            placeholder={
              supportsVision
                ? "Message Dedsec... (or paste screenshot)"
                : "Message Dedsec... (attach documents only)"
            }
            className="w-full bg-transparent px-4 pt-3.5 pb-2 text-[15px] text-[#0d0d0d] dark:text-neutral-100 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none resize-none leading-relaxed"
          />

          {/* Bottom Controls Bar */}
          <div className="flex items-center justify-between px-3 pb-2.5 pt-1 gap-1.5 sm:gap-2 overflow-visible">
            {/* Left Controls: Prompt Mode Pill, Attach, Unified Tools & Capabilities */}
            <div className="flex items-center gap-1.5 flex-nowrap min-w-0 overflow-visible py-0.5">

              {/* Auto-Fix Typos Toggle (Icon Button) */}
              <button
                type="button"
                onClick={() => setAutoSpellFix(!autoSpellFix)}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
                  autoSpellFix
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800/80 shadow-2xs'
                    : 'bg-white dark:bg-[#252525] text-neutral-400 dark:text-neutral-500 border-neutral-200 dark:border-neutral-700 hover:text-neutral-700'
                }`}
                title={autoSpellFix ? "Auto-correct typos is ON (Click to disable)" : "Auto-correct typos is OFF (Click to enable)"}
              >
                <SpellCheck className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${autoSpellFix ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-400'}`} />
              </button>

              {/* Attach Button */}
              <input
                ref={fileInputRef}
                type="file"
                accept={
                  supportsVision
                    ? "image/*,.pdf,.txt,.md,.py,.ts,.js,.json,.c,.cpp,.doc,.docx,.csv"
                    : ".pdf,.txt,.md,.py,.ts,.js,.json,.c,.cpp,.doc,.docx,.csv"
                }
                multiple
                className="hidden"
                onChange={handleFileSelect}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-[#e8e8e8] dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white text-xs font-medium transition-colors cursor-pointer"
                title={
                  supportsVision
                    ? "Attach files or screenshots"
                    : "Attach documents (Vision mmproj projector required for images)"
                }
              >
                <Paperclip className="w-4 h-4" />
                <span className="hidden sm:inline">Attach</span>
                {!supportsVision && (
                  <span className="text-[10px] text-neutral-400 bg-neutral-200/70 dark:bg-neutral-800 px-1.5 py-0.2 rounded-full">
                    Docs Only
                  </span>
                )}
              </button>

              {/* 1. Tools Hub Button */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  id="btn-tools-menu"
                  onClick={() => {
                    setCapabilitiesTab('tools');
                    setIsToolsMenuOpen((prev) => !prev);
                  }}
                  style={
                    isToolsMenuOpen || activeToolsCount > 0
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-soft-border)',
                          color: 'var(--accent-text)'
                        }
                      : undefined
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border shrink-0 ${
                    isToolsMenuOpen || activeToolsCount > 0
                      ? 'font-semibold shadow-2xs'
                      : 'bg-white hover:bg-[#f0f0f0] dark:bg-[#252525] dark:hover:bg-[#2e2e2e] text-neutral-700 dark:text-neutral-200 border-[#d8d8d8] dark:border-neutral-700'
                  }`}
                  title="Configure Autonomous Agent Tools & Routing"
                >
                  <Wrench
                    className="w-3.5 h-3.5"
                    style={isToolsMenuOpen || activeToolsCount > 0 ? { color: 'var(--accent-primary)' } : undefined}
                  />
                  <span className="hidden sm:inline">Tools</span>
                  {activeToolsCount > 0 && (
                    <span
                      style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                      className="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shadow-2xs"
                    >
                      {activeToolsCount}
                    </span>
                  )}
                  <ChevronDown className={`w-3 h-3 opacity-60 transition-transform ${isToolsMenuOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {/* 2. Plugins Button & In-Composer Popover */}
              <div ref={pluginsPopoverRef} className="relative shrink-0">
                <button
                  type="button"
                  id="btn-composer-plugins"
                  onClick={() => {
                    setIsPluginsPopoverOpen(!isPluginsPopoverOpen);
                    setIsToolsMenuOpen(false);
                  }}
                  style={
                    isPluginsPopoverOpen || activePluginsCount > 0
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-soft-border)',
                          color: 'var(--accent-text)'
                        }
                      : undefined
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border shrink-0 ${
                    isPluginsPopoverOpen || activePluginsCount > 0
                      ? 'font-semibold shadow-2xs'
                      : 'bg-white hover:bg-[#f0f0f0] dark:bg-[#252525] dark:hover:bg-[#2e2e2e] text-neutral-700 dark:text-neutral-200 border-[#d8d8d8] dark:border-neutral-700'
                  }`}
                  title="Sandboxed Execution Plugins"
                >
                  <Plug
                    className="w-3.5 h-3.5"
                    style={isPluginsPopoverOpen || activePluginsCount > 0 ? { color: 'var(--accent-primary)' } : undefined}
                  />
                  <span className="hidden sm:inline">Plugins</span>
                  {activePluginsCount > 0 && (
                    <span
                      style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                      className="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shadow-2xs"
                    >
                      {activePluginsCount}
                    </span>
                  )}
                  <ChevronDown className={`w-3 h-3 opacity-60 transition-transform ${isPluginsPopoverOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* In-Composer Plugins Popover */}
                {isPluginsPopoverOpen && (
                  <div className="absolute bottom-full mb-2 left-0 z-50 w-[310px] sm:w-[380px] max-w-[calc(100vw-24px)] max-h-[min(360px,60vh)] bg-white/95 dark:bg-[#1c1c1c]/95 backdrop-blur-md border border-neutral-200/90 dark:border-neutral-700/80 rounded-2xl shadow-2xl p-3 animate-in fade-in slide-in-from-bottom-2 text-neutral-900 dark:text-neutral-100 flex flex-col">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
                      <div className="flex items-center gap-2">
                        <div
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                          className="w-5 h-5 rounded-lg flex items-center justify-center shrink-0"
                        >
                          <Plug className="w-3 h-3" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold">Plugins Sandbox</span>
                          <span className="text-[9px] text-neutral-400 dark:text-neutral-500 block">Workspace extensions</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)', color: 'var(--accent-text)' }}
                          className="text-[9px] font-mono font-medium px-2 py-0.5 rounded-full border"
                        >
                          {activePluginsCount} active
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsPluginsPopoverOpen(false)}
                          className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Search Filter */}
                    <div className="relative mb-2 shrink-0">
                      <Search className="w-3 h-3 text-neutral-400 absolute left-2.5 top-2" />
                      <input
                        type="text"
                        value={pluginFilter}
                        onChange={(e) => setPluginFilter(e.target.value)}
                        placeholder="Filter plugins..."
                        className="w-full text-[11px] bg-neutral-50 dark:bg-[#262626] border border-neutral-200 dark:border-neutral-700 rounded-lg pl-7 pr-3 py-1 focus:outline-none text-neutral-800 dark:text-neutral-200 placeholder-neutral-400"
                      />
                      {pluginFilter && (
                        <button
                          type="button"
                          onClick={() => setPluginFilter('')}
                          className="absolute right-2 top-1.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Plugins List */}
                    <div className="space-y-1 max-h-[190px] overflow-y-auto pr-0.5 flex-1 min-h-0">
                      {filteredPlugins.length === 0 ? (
                        <div className="text-center py-5 text-xs text-neutral-400">
                          No matching plugins found
                        </div>
                      ) : (
                        filteredPlugins.map((plugin) => (
                          <div
                            key={plugin.id}
                            onClick={() => togglePlugin(plugin.id)}
                            style={plugin.isEnabled ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-soft-border)' } : undefined}
                            className={`flex items-center justify-between p-1.5 px-2.5 rounded-xl border transition-all cursor-pointer ${
                              plugin.isEnabled
                                ? 'shadow-2xs'
                                : 'bg-white dark:bg-[#242424] hover:bg-neutral-50 dark:hover:bg-[#2a2a2a] border-neutral-100 dark:border-neutral-800'
                            }`}
                          >
                            <div className="flex items-center gap-2 pr-2 min-w-0">
                              <div
                                style={plugin.isEnabled ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                                  plugin.isEnabled ? 'shadow-xs' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                                }`}
                              >
                                {renderPluginIcon(plugin.iconName)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-semibold leading-tight truncate">{plugin.name}</span>
                                  {plugin.isEnabled && (
                                    <span
                                      style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                                      className="text-[8px] font-bold px-1 rounded shadow-2xs"
                                    >
                                      ON
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-neutral-500 dark:text-neutral-400 leading-tight truncate">
                                  {plugin.description}
                                </p>
                              </div>
                            </div>

                            {/* iOS Switch */}
                            <div
                              style={plugin.isEnabled ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                              className={`w-7 h-4 rounded-full transition-colors relative shrink-0 ${
                                plugin.isEnabled ? '' : 'bg-neutral-300 dark:bg-neutral-600'
                              }`}
                            >
                              <div
                                className={`w-3 h-3 rounded-full bg-white transition-transform absolute top-0.5 left-0.5 shadow-xs ${
                                  plugin.isEnabled ? 'translate-x-3' : 'translate-x-0'
                                }`}
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1.5 mt-1.5 border-t border-neutral-100 dark:border-neutral-800 text-[9px] text-neutral-400 shrink-0">
                      <span>{activePluginsCount} of {plugins.length} active</span>
                      <button
                        type="button"
                        onClick={() => {
                          const allEnabled = plugins.every((p) => p.isEnabled);
                          setPlugins((prev) => prev.map((p) => ({ ...p, isEnabled: !allEnabled })));
                        }}
                        style={{ color: 'var(--accent-primary)' }}
                        className="hover:underline font-medium cursor-pointer"
                      >
                        {plugins.every((p) => p.isEnabled) ? 'Disable All' : 'Enable All'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Skills Button (Directly opens full Agent Skills Catalog) */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  id="btn-composer-skills"
                  onClick={() => {
                    setIsSkillsModalOpen(true);
                    setIsPluginsPopoverOpen(false);
                  }}
                  style={
                    selectedSkills.length > 0
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-soft-border)',
                          color: 'var(--accent-text)'
                        }
                      : undefined
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border shrink-0 ${
                    selectedSkills.length > 0
                      ? 'font-semibold shadow-2xs'
                      : 'bg-white hover:bg-[#f0f0f0] dark:bg-[#252525] dark:hover:bg-[#2e2e2e] text-neutral-700 dark:text-neutral-200 border-[#d8d8d8] dark:border-neutral-700'
                  }`}
                  title="Open 1,900+ Agent Skills Catalog"
                >
                  <Sparkles
                    className="w-3.5 h-3.5"
                    style={selectedSkills.length > 0 ? { color: 'var(--accent-primary)' } : undefined}
                  />
                  <span className="hidden sm:inline">Skills</span>
                  {selectedSkills.length > 0 && (
                    <span
                      style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                      className="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shadow-2xs"
                    >
                      {selectedSkills.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Right Controls: Quick Enhance (Icon Only), Mic, Voice Assistant, Circular Send Button */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Quick Prompt Enhancer Sparkle Button (Prompt Cowboy) */}
              <button
                type="button"
                id="btn-prompt-enhancer"
                onClick={() => setIsEnhancerModalOpen(true)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/80 transition-all cursor-pointer shadow-2xs hover:scale-105"
                title="Turn lazy prompts into great ones (Prompt Cowboy AI Enhancer)"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
              </button>

              {/* Voice Dictation Microphone */}
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={isTranscribing}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isTranscribing
                    ? 'bg-amber-500 text-white animate-spin shadow-md'
                    : isListening
                    ? 'bg-rose-500 text-white animate-pulse shadow-md shadow-rose-200'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-[#e8e8e8] dark:hover:bg-neutral-800'
                }`}
                title={isTranscribing ? "Transcribing voice with AI Whisper..." : isListening ? "Listening... click to stop & transcribe" : "Voice dictation (Microphone)"}
              >
                {isTranscribing ? <Loader2 className="w-4 h-4 animate-spin" /> : isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              {/* Real-time Voice Assistant Button (Accent Dynamic Style) */}
              <button
                type="button"
                onClick={() => setIsVoiceAssistantOpen(true)}
                style={{ backgroundColor: 'var(--accent-primary)' }}
                className="w-8 h-8 rounded-full text-white flex items-center justify-center transition-transform hover:scale-105 active:scale-95 shadow-sm cursor-pointer"
                title="Voice Assistant Mode"
              >
                <div className="flex items-center gap-0.5">
                  <span className="w-0.5 h-2.5 bg-white rounded-full animate-pulse" />
                  <span className="w-0.5 h-4 bg-white rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
                  <span className="w-0.5 h-2 bg-white rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
                </div>
              </button>

              {/* Send / Stop Button (Accent Dynamic Style) */}
              {isStreaming ? (
                <button
                  onClick={onStop}
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                  className="w-8 h-8 rounded-full text-white flex items-center justify-center transition-colors cursor-pointer shadow-sm hover:opacity-90 active:scale-95"
                  title="Stop generation"
                >
                  <Square className="w-3.5 h-3.5 fill-white" />
                </button>
              ) : (
                <button
                  id="btn-send-message"
                  onClick={handleSubmit}
                  disabled={!input.trim() && attachedFiles.length === 0}
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                  className="w-8 h-8 rounded-full text-white disabled:opacity-25 flex items-center justify-center transition-all cursor-pointer shadow-sm hover:opacity-90 active:scale-95 hover:shadow-md"
                  title="Send prompt (Enter)"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="text-center mt-2 text-[11px] text-neutral-500 flex items-center justify-center gap-1.5 flex-wrap">
          <DedsecBrand size="xs" showBadge={false} />
          <span>Workspace can make mistakes. Verify important code & architecture.</span>
        </div>
      </div>

      {/* Voice Assistant Fullscreen Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceAssistantOpen}
        onClose={() => setIsVoiceAssistantOpen(false)}
        activeModelName={activeModelName}
        onSendMessage={(voiceText) => {
          setIsVoiceAssistantOpen(false);
          setInput(voiceText);
        }}
      />

      {/* Unified Capabilities & Tools Hub Modal */}
      <CapabilitiesModal
        isOpen={isToolsMenuOpen}
        onClose={() => setIsToolsMenuOpen(false)}
        autoAgentRouting={autoAgentRouting}
        onToggleAutoAgentRouting={() => setAutoAgentRouting((prev) => !prev)}
        webSearch={webSearch}
        onToggleWebSearch={() => setWebSearch((prev) => !prev)}
        thinkMode={thinkMode}
        onToggleThinkMode={() => setThinkMode((prev) => !prev)}
        researchMode={researchMode}
        onToggleResearchMode={() => setResearchMode((prev) => !prev)}
        codeAnalysisMode={codeAnalysisMode}
        onToggleCodeAnalysisMode={() => setCodeAnalysisMode((prev) => !prev)}
        threatAnalysisMode={threatAnalysisMode}
        onToggleThreatAnalysisMode={() => setThreatAnalysisMode((prev) => !prev)}
        codeRunnerMode={codeRunnerMode}
        onToggleCodeRunnerMode={() => setCodeRunnerMode((prev) => !prev)}
        terminalRunnerMode={terminalRunnerMode}
        onToggleTerminalRunnerMode={() => setTerminalRunnerMode((prev) => !prev)}
        gitAnalysisMode={gitAnalysisMode}
        onToggleGitAnalysisMode={() => setGitAnalysisMode((prev) => !prev)}
        apiTestingMode={apiTestingMode}
        onToggleApiTestingMode={() => setApiTestingMode((prev) => !prev)}
        browserScraperMode={browserScraperMode}
        onToggleBrowserScraperMode={() => setBrowserScraperMode((prev) => !prev)}
        memoryRecallMode={memoryRecallMode}
        onToggleMemoryRecallMode={() => setMemoryRecallMode((prev) => !prev)}
        onOpenSecurityModal={(tab, topic) => openSecurityToolModal(tab, topic, '')}
      />

      {/* Skills Modal (1,900+ Indexed Skills) */}
      <SkillsModal
        isOpen={isSkillsModalOpen}
        onClose={() => setIsSkillsModalOpen(false)}
        selectedSkills={selectedSkills}
        onToggleSkill={toggleSkill}
        onSelectSkills={(skills) => setSelectedSkills(skills)}
        onClearSkills={() => setSelectedSkills([])}
      />

      {/* Security Research & Website Explorer Compact Modal */}
      <SecurityResearchModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        onStartResearch={handleStartResearch}
        initialTopic={securityModalTopic}
        initialUrl={securityModalUrl}
        initialTab={securityModalTab}
      />

      {/* Universal Prompt Enhancer Modal (Lazy Prompt vs High-Quality RCTFC) */}
      <PromptEnhancerModal
        isOpen={isEnhancerModalOpen}
        onClose={() => setIsEnhancerModalOpen(false)}
        lazyInput={input}
        activeModelName={activeModelDisplayName || activeModelName}
        onSendEnhanced={(enhancedText) => {
          setIsEnhancerModalOpen(false);
          executeSend(enhancedText);
        }}
        onSendLazy={(lazyText) => {
          setIsEnhancerModalOpen(false);
          executeSend(lazyText);
        }}
        onInsertToComposer={(text) => {
          setInput(text);
          setIsEnhancerModalOpen(false);
        }}
      />
    </div>
  );
};
