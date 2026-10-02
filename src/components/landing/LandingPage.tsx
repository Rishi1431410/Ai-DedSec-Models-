'use client';

import React, { useState, useEffect } from 'react';
import {
  Download,
  Shield,
  Zap,
  Terminal,
  Cpu,
  Bot,
  Sparkles,
  Layers,
  ArrowRight,
  CheckCircle2,
  Lock,
  ExternalLink,
  Laptop,
  Smartphone,
  Apple,
  RefreshCw,
  Eye,
  EyeOff,
  User,
  Mail,
  AlertCircle,
  Loader2,
  ChevronRight,
  Flame,
  Sun,
  Moon,
  Wifi,
  WifiOff,
  Copy,
  Check,
  Code2,
  Swords,
  Box,
  HardDrive,
  Workflow
} from 'lucide-react';
import { DedsecBrand } from '../ui/DedsecBrand';
import { UserPublicProfile } from '@/lib/types';
import { AuthGate } from '@/components/auth/AuthGate';

interface LandingPageProps {
  onEnterApp: () => void;
  currentUser: UserPublicProfile | null;
  onLoginSuccess: (user: UserPublicProfile) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onEnterApp,
  currentUser,
  onLoginSuccess
}) => {
  const [detectedOs, setDetectedOs] = useState<'windows' | 'mac' | 'android' | 'linux'>('windows');
  const [activeDownloadTab, setActiveDownloadTab] = useState<'windows' | 'mac' | 'android'>('windows');
  const [activeCodeTab, setActiveCodeTab] = useState<'cli' | 'gguf' | 'agent' | 'battle'>('cli');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [currentTheme, setCurrentTheme] = useState<'dark' | 'light' | 'system'>('dark');
  const [downloadSuccessMessage, setDownloadSuccessMessage] = useState<string | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  useEffect(() => {
    // Detect OS & Theme
    if (typeof window !== 'undefined') {
      const ua = window.navigator.userAgent.toLowerCase();
      if (ua.includes('android')) {
        setDetectedOs('android');
        setActiveDownloadTab('android');
      } else if (ua.includes('mac')) {
        setDetectedOs('mac');
        setActiveDownloadTab('mac');
      } else if (ua.includes('linux')) {
        setDetectedOs('linux');
        setActiveDownloadTab('windows');
      } else {
        setDetectedOs('windows');
        setActiveDownloadTab('windows');
      }

      const syncTheme = () => {
        const isDark = document.documentElement.classList.contains('dark');
        setCurrentTheme(isDark ? 'dark' : 'light');
      };
      syncTheme();

      const observer = new MutationObserver(syncTheme);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

      window.addEventListener('theme-changed', syncTheme);
      return () => {
        observer.disconnect();
        window.removeEventListener('theme-changed', syncTheme);
      };
    }
  }, []);

  const toggleTheme = () => {
    const next = currentTheme === 'dark' ? 'light' : 'dark';
    setCurrentTheme(next);
    try {
      localStorage.setItem('dedsec_appearance', next);
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      window.dispatchEvent(new CustomEvent('theme-changed', { detail: next }));
    } catch {}
  };

  const handleLaunchClick = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (!currentUser) {
      setAuthError('Please sign in or create an account to access the sovereign workspace.');
      setIsAuthModalOpen(true);
      return;
    }
    onEnterApp();
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(id);
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  const handleDownload = (platform: 'windows' | 'mac' | 'android') => {
    const link = document.createElement('a');
    link.href = `/api/download?platform=${platform}`;
    link.setAttribute('download', '');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    const platformLabels = {
      windows: 'DedSec-AI-Setup-1.0.0.exe (Windows x64)',
      mac: 'DedSec-AI-1.0.0.dmg (macOS Universal M1-M4 & Intel)',
      android: 'DedSec-AI-Mobile-1.0.0.apk (Android ARM64)'
    };

    setDownloadSuccessMessage(`Downloading ${platformLabels[platform]}... Your official installer will begin immediately.`);
    setTimeout(() => setDownloadSuccessMessage(null), 5000);
  };

  const codeSnippets = {
    cli: `# 1. Install DedSec sovereign runtime via terminal
curl -fsSL https://dedsec.ai/install.sh | bash

# 2. Launch air-gapped agent with autonomous tools
dedsec run deepseek-r1:70b --air-gapped --tools --cuda

# 3. Connect to local IPC socket & hybrid bridge
dedsec status --json`,
    gguf: `// Load and quantize local model into VRAM
import { LocalInferenceEngine } from '@dedsec/core';

const engine = new LocalInferenceEngine({
  modelPath: './models/deepseek-r1-q4_k_m.gguf',
  gpuLayers: 42,
  contextSize: 32768,
  zeroTelemetry: true
});

const stream = await engine.generate({
  prompt: 'Synthesize optimal zero-trust proxy architecture',
  temperature: 0.2
});`,
    agent: `// Autonomous multi-step agent planner loop
const agent = new AutonomousAgent({
  model: 'dedsec-ai-v1',
  skills: ['cybersecurity', 'kernel-debugging', 'fullstack'],
  tools: [workspaceFiles, terminalRunner, codeSandbox],
  maxSteps: 12
});

const result = await agent.solve({
  goal: 'Audit API routes for rate limits & generate patch diff'
});`,
    battle: `// Box Fight Shootout: evaluate two frontier models side-by-side
const arena = new ModelBattleArena({
  fighterA: 'deepseek-r1:70b',
  fighterB: 'codestral-latest',
  judge: 'auto-evaluator'
});

const combat = await arena.evaluate({
  prompt: 'Write concurrent actor model in Rust with lock-free queues',
  metrics: ['correctness', 'latency', 'token-efficiency']
});`
  };

  return (
    <div className="w-full min-h-screen bg-white dark:bg-[#000000] text-neutral-900 dark:text-[#ededed] flex flex-col font-sans selection:bg-neutral-900 selection:text-white dark:selection:bg-white dark:selection:text-black relative overflow-x-hidden">
      {/* Ambient Lighting Gradient & Subtle Dot Grid */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(99,102,241,0.12),rgba(255,255,255,0))] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(120,119,198,0.22),rgba(255,255,255,0))] pointer-events-none -z-10" />
      <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#262626_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none -z-10 opacity-70" />

      {/* Top Notification Toast */}
      {downloadSuccessMessage && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-3 bg-white dark:bg-[#0a0a0a] border border-neutral-200 dark:border-[#333333] text-neutral-900 dark:text-white px-5 py-3.5 rounded-xl shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span className="text-sm font-medium">{downloadSuccessMessage}</span>
        </div>
      )}

      {/* Sticky Minimalist Header */}
      <header className="sticky top-0 z-50 w-full border-b border-neutral-200 dark:border-[#1f1f1f] bg-white/80 dark:bg-black/75 backdrop-blur-xl transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Left: DedSec Wordmark */}
          <div className="flex items-center gap-8">
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2.5 group cursor-pointer text-left focus:outline-none"
            >
              <svg viewBox="0 0 115 100" className="w-5 h-4 fill-black dark:fill-white transition-transform group-hover:scale-105">
                <path d="M57.5 0 115 100H0z" />
              </svg>
              <span className="font-extrabold text-neutral-950 dark:text-white tracking-widest text-sm font-sans">
                DEDSEC
              </span>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-medium rounded-full bg-neutral-100 dark:bg-[#161616] text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-[#2e2e2e]">
                v1.0.1
              </span>
            </button>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-6 text-sm text-neutral-600 dark:text-neutral-400 font-medium">
              <a href="#features" className="hover:text-black dark:hover:text-white transition-colors">Features</a>
              <a href="#models" className="hover:text-black dark:hover:text-white transition-colors">Models</a>
              <a href="#skills" className="hover:text-black dark:hover:text-white transition-colors">Skills</a>
              <a href="#architecture" className="hover:text-black dark:hover:text-white transition-colors">Architecture</a>
              <a href="#downloads" className="hover:text-black dark:hover:text-white transition-colors flex items-center gap-1.5 text-neutral-800 dark:text-neutral-300">
                <Download className="w-3.5 h-3.5" />
                <span>Downloads</span>
              </a>
            </nav>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              title={`Switch to ${currentTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
              className="p-2 rounded-full text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1a1a1a] transition-colors cursor-pointer"
            >
              {currentTheme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-neutral-700" />}
            </button>

            {currentUser ? (
              <div className="flex items-center gap-3">
                <span className="text-xs text-neutral-600 dark:text-neutral-400 hidden sm:inline">
                  Signed in as <strong className="text-neutral-900 dark:text-white">{currentUser.name || currentUser.email}</strong>
                </span>
                <button
                  id="btn-launch-workspace-header"
                  onClick={handleLaunchClick}
                  className="flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-black hover:bg-neutral-800 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-all shadow-sm dark:shadow-[0_0_20px_rgba(255,255,255,0.2)] active:scale-95 cursor-pointer"
                >
                  <span>Launch Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => { setAuthError(null); setIsAuthModalOpen(true); }}
                  className="px-3.5 py-1.5 text-xs sm:text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
                >
                  Log In
                </button>
                <button
                  id="btn-launch-workspace-header"
                  onClick={handleLaunchClick}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-black hover:bg-neutral-800 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-all shadow-sm dark:shadow-[0_0_20px_rgba(255,255,255,0.2)] active:scale-95 cursor-pointer"
                >
                  <span>Launch Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-16 pb-20 md:pt-28 md:pb-28 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          {/* Announcement Pill Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-100 dark:bg-[#0d0d0d] border border-neutral-200 dark:border-[#262626] text-neutral-700 dark:text-neutral-300 text-xs font-mono font-medium mb-8 hover:border-neutral-400 dark:hover:border-neutral-500 transition-colors shadow-xs">
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>DedSec Sovereign AI v1.0.1 • 540+ Models • Hybrid Air-Gap</span>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold tracking-tight text-neutral-950 dark:text-white mb-8 max-w-5xl mx-auto leading-[1.05]">
            The sovereign AI stack for{' '}
            <span className="bg-gradient-to-b from-neutral-900 via-neutral-700 to-neutral-500 dark:from-white dark:via-neutral-200 dark:to-neutral-500 bg-clip-text text-transparent">
              apps, models & agents.
            </span>
          </h1>

          <p className="max-w-3xl mx-auto text-base sm:text-xl text-neutral-600 dark:text-neutral-400 font-normal leading-relaxed mb-10">
            Run <strong>540+ local GGUF and cloud models</strong> with zero telemetry, or orchestrate autonomous agents with 
            <strong> 1,905+ tactical skills</strong>, multi-model shootout arenas, and sub-10ms native execution.
          </p>

          {/* Dual CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
            <button
              id="btn-hero-launch-workspace"
              onClick={handleLaunchClick}
              className="flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold bg-black hover:bg-neutral-800 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-all shadow-md dark:shadow-[0_0_25px_rgba(255,255,255,0.25)] hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              <span>Launch Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleDownload(detectedOs === 'mac' ? 'mac' : detectedOs === 'android' ? 'android' : 'windows')}
              className="flex items-center gap-2.5 px-6 py-3.5 rounded-full text-sm font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-800 dark:bg-[#111111] dark:hover:bg-[#1a1a1a] dark:text-neutral-200 border border-neutral-300 dark:border-[#262626] hover:border-neutral-400 dark:hover:border-neutral-500 transition-all active:scale-95 cursor-pointer"
            >
              <Download className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
              <span>
                Download for {detectedOs === 'mac' ? 'macOS (.dmg)' : detectedOs === 'android' ? 'Android (.apk)' : 'Windows (.exe)'}
              </span>
            </button>
          </div>

          {/* Interactive Code / Terminal Showcase */}
          <div className="max-w-4xl mx-auto rounded-2xl border border-neutral-200 dark:border-[#222222] bg-neutral-50 dark:bg-[#0a0a0a] shadow-xl dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.9)] overflow-hidden text-left">
            {/* Window Top Bar with Tabs */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-[#1f1f1f] bg-neutral-100/90 dark:bg-[#070707]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-neutral-300 dark:bg-[#2a2a2a] inline-block" />
                <span className="w-3 h-3 rounded-full bg-neutral-300 dark:bg-[#2a2a2a] inline-block" />
                <span className="w-3 h-3 rounded-full bg-neutral-300 dark:bg-[#2a2a2a] inline-block" />
                <span className="ml-3 font-mono text-xs text-neutral-600 dark:text-neutral-400">dedsec-engine // terminal runtime</span>
              </div>

              {/* Code Snippet Tabs */}
              <div className="flex items-center gap-1 bg-neutral-200/80 dark:bg-[#141414] p-1 rounded-lg border border-neutral-300 dark:border-[#222222]">
                <button
                  onClick={() => setActiveCodeTab('cli')}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                    activeCodeTab === 'cli' ? 'bg-white dark:bg-[#222222] text-black dark:text-white font-medium shadow-xs' : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-neutral-200'
                  }`}
                >
                  CLI
                </button>
                <button
                  onClick={() => setActiveCodeTab('gguf')}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                    activeCodeTab === 'gguf' ? 'bg-white dark:bg-[#222222] text-black dark:text-white font-medium shadow-xs' : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-neutral-200'
                  }`}
                >
                  Local GGUF
                </button>
                <button
                  onClick={() => setActiveCodeTab('agent')}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                    activeCodeTab === 'agent' ? 'bg-white dark:bg-[#222222] text-black dark:text-white font-medium shadow-xs' : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-neutral-200'
                  }`}
                >
                  Agent Loop
                </button>
                <button
                  onClick={() => setActiveCodeTab('battle')}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                    activeCodeTab === 'battle' ? 'bg-white dark:bg-[#222222] text-black dark:text-white font-medium shadow-xs' : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-neutral-200'
                  }`}
                >
                  Battle Arena
                </button>
              </div>

              {/* Copy snippet button */}
              <button
                onClick={() => copyToClipboard(codeSnippets[activeCodeTab], activeCodeTab)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white bg-white dark:bg-[#141414] hover:bg-neutral-100 dark:hover:bg-[#1f1f1f] border border-neutral-300 dark:border-[#222222] transition-colors"
                title="Copy code snippet"
              >
                {copiedSnippet === activeCodeTab ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Code Body */}
            <div className="p-6 font-mono text-xs sm:text-sm leading-relaxed overflow-x-auto text-neutral-800 dark:text-neutral-300">
              <pre>
                <code>{codeSnippets[activeCodeTab]}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Bar */}
      <section className="border-y border-neutral-200 dark:border-[#1f1f1f] bg-neutral-50/80 dark:bg-[#050505]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="border-l-2 border-neutral-300 dark:border-[#262626] pl-4">
              <div className="text-3xl sm:text-4xl font-extrabold text-neutral-950 dark:text-white tracking-tight font-mono mb-1">540+</div>
              <div className="text-xs uppercase tracking-wider text-neutral-500 font-medium">Universal Models Supported</div>
            </div>
            <div className="border-l-2 border-neutral-300 dark:border-[#262626] pl-4">
              <div className="text-3xl sm:text-4xl font-extrabold text-neutral-950 dark:text-white tracking-tight font-mono mb-1">1,905</div>
              <div className="text-xs uppercase tracking-wider text-neutral-500 font-medium">Indexed Tactical Skills</div>
            </div>
            <div className="border-l-2 border-neutral-300 dark:border-[#262626] pl-4">
              <div className="text-3xl sm:text-4xl font-extrabold text-neutral-950 dark:text-white tracking-tight font-mono mb-1">0%</div>
              <div className="text-xs uppercase tracking-wider text-neutral-500 font-medium">External Telemetry / Air-Gapped</div>
            </div>
            <div className="border-l-2 border-neutral-300 dark:border-[#262626] pl-4">
              <div className="text-3xl sm:text-4xl font-extrabold text-neutral-950 dark:text-white tracking-tight font-mono mb-1">&lt; 10ms</div>
              <div className="text-xs uppercase tracking-wider text-neutral-500 font-medium">Native Hardware Latency</div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Grid Features Showcase */}
      <section id="features" className="py-24 border-b border-neutral-200 dark:border-[#1f1f1f] bg-white dark:bg-[#000000] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-16 text-left">
            <div className="text-xs font-mono font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-3">
              AGENTIC INFRASTRUCTURE
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-neutral-950 dark:text-white tracking-tight mb-4">
              Engineered for absolute autonomy, performance, and confidentiality.
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400 text-base sm:text-lg">
              A complete software stack designed to replace brittle cloud dependencies with sovereign local execution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Bento Card 1: Double Width */}
            <div className="md:col-span-2 p-8 rounded-2xl border border-neutral-200 dark:border-[#222222] bg-neutral-50/70 dark:bg-[#080808] hover:border-neutral-400 dark:hover:border-[#383838] transition-all group flex flex-col justify-between shadow-xs">
              <div>
                <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-[#262626] flex items-center justify-center text-black dark:text-white mb-6 group-hover:scale-105 transition-transform">
                  <Cpu className="w-5 h-5" />
                </div>
                <h3 className="text-2xl font-bold text-neutral-950 dark:text-white mb-3">Universal Local & Hybrid Model Engine</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xl">
                  Connects directly to your local hardware. Run DeepSeek-R1, Qwen-2.5-Coder, Llama-3.3, and custom GGUF quants with NVIDIA CUDA, Metal, and DirectML acceleration. Seamlessly switch between air-gapped local offline execution and cloud frontier APIs.
                </p>
              </div>
              <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-[#1a1a1a] flex flex-wrap items-center gap-4 text-xs font-mono text-neutral-600 dark:text-neutral-400">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> llama.cpp & Ollama IPC</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Automatic Failover on 429/503</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> BYOK Cloud Vault</span>
              </div>
            </div>

            {/* Bento Card 2 */}
            <div className="p-8 rounded-2xl border border-neutral-200 dark:border-[#222222] bg-neutral-50/70 dark:bg-[#080808] hover:border-neutral-400 dark:hover:border-[#383838] transition-all group flex flex-col justify-between shadow-xs">
              <div>
                <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-[#262626] flex items-center justify-center text-black dark:text-white mb-6 group-hover:scale-105 transition-transform">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-neutral-950 dark:text-white mb-3">1,905+ Tactical Skills</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  A massive pre-indexed catalog of procedures across cybersecurity, full-stack programming, cloud architecture, system debugging, and deep investigative workflows. Dynamically matched to prompt intents.
                </p>
              </div>
              <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-[#1a1a1a] text-xs font-mono text-neutral-600 dark:text-neutral-400">
                <span>Semantic vector match in &lt;2ms</span>
              </div>
            </div>

            {/* Bento Card 3 */}
            <div className="p-8 rounded-2xl border border-neutral-200 dark:border-[#222222] bg-neutral-50/70 dark:bg-[#080808] hover:border-neutral-400 dark:hover:border-[#383838] transition-all group flex flex-col justify-between shadow-xs">
              <div>
                <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-[#262626] flex items-center justify-center text-black dark:text-white mb-6 group-hover:scale-105 transition-transform">
                  <Terminal className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-neutral-950 dark:text-white mb-3">Real Tool Execution Sandbox</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Autonomous agent loop executes real workspace filesystem inspection, secure sandbox script evaluation, live terminal tasks, git explorer, and live web research without simulated mockups.
                </p>
              </div>
              <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-[#1a1a1a] text-xs font-mono text-neutral-600 dark:text-neutral-400">
                <span>7 Core Native Sandbox Tools</span>
              </div>
            </div>

            {/* Bento Card 4 */}
            <div className="p-8 rounded-2xl border border-neutral-200 dark:border-[#222222] bg-neutral-50/70 dark:bg-[#080808] hover:border-neutral-400 dark:hover:border-[#383838] transition-all group flex flex-col justify-between shadow-xs">
              <div>
                <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-[#262626] flex items-center justify-center text-black dark:text-white mb-6 group-hover:scale-105 transition-transform">
                  <Swords className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-neutral-950 dark:text-white mb-3">Box Fight Arena & Co-op</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Battle Mode pit two models against each other to evaluate responses side-by-side with automatic judging. Co-op Mode lets two models decompose and synthesize multi-stage tasks collaboratively.
                </p>
              </div>
              <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-[#1a1a1a] text-xs font-mono text-neutral-600 dark:text-neutral-400">
                <span>Side-by-side comparative benchmarking</span>
              </div>
            </div>

            {/* Bento Card 5: Double Width */}
            <div className="md:col-span-2 p-8 rounded-2xl border border-neutral-200 dark:border-[#222222] bg-neutral-50/70 dark:bg-[#080808] hover:border-neutral-400 dark:hover:border-[#383838] transition-all group flex flex-col justify-between shadow-xs">
              <div>
                <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-[#262626] flex items-center justify-center text-black dark:text-white mb-6 group-hover:scale-105 transition-transform">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-2xl font-bold text-neutral-950 dark:text-white mb-3">Hardware-Grade Air-Gapped Security</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xl">
                  Zero external tracking, zero cloud telemetry, zero model training on your proprietary data. 
                  Encrypted local SQLite database with PBKDF2 password hashing, AES-256-GCM secret vaults, and RBAC admin controls.
                </p>
              </div>
              <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-[#1a1a1a] flex flex-wrap items-center gap-4 text-xs font-mono text-neutral-600 dark:text-neutral-400">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Air-Gapped Flight Mode</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> 100% Local Encrypted Database</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Zero Outbound Network Calls</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Models & Engine Section */}
      <section id="models" className="py-24 border-b border-neutral-200 dark:border-[#1f1f1f] bg-neutral-50/60 dark:bg-[#050505]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
            <div className="lg:w-1/2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-200/70 dark:bg-[#141414] text-neutral-700 dark:text-neutral-300 text-xs font-mono mb-4 border border-neutral-300 dark:border-[#262626]">
                <Layers className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                HYBRID ENGINE & INFERENCE
              </div>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-neutral-950 dark:text-white tracking-tight mb-6">
                540+ Model Catalog with Intelligent Auto-Routing
              </h2>
              <p className="text-neutral-600 dark:text-neutral-400 text-base leading-relaxed mb-8">
                Whether you need DeepSeek-R1 for complex multi-step reasoning, Qwen-2.5-Coder for full-stack architecture, 
                or a featherweight local 3B model for offline air-gapped flight mode, DedSec seamlessly handles model selection, context limits, and token budgeting.
              </p>
              <ul className="space-y-4 text-sm text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Zero Downtime Auto-Router</strong>: Auto-detects rate limits (429/503) and transparently reroutes without breaking conversation flow.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Native Ollama Bridge</strong>: Auto-discovers local models running on port 11434 and pairs with custom GGUF directories.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>BYOK Cloud Vault</strong>: Securely store your API keys for Groq, OpenRouter, Anthropic, Gemini, and OpenAI with AES-256 encryption.</span>
                </li>
              </ul>
            </div>

            <div className="lg:w-1/2 w-full">
              <div className="rounded-2xl border border-neutral-200 dark:border-[#222222] bg-white dark:bg-[#0a0a0a] p-6 shadow-xl font-mono text-xs">
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-neutral-200 dark:border-[#1f1f1f] text-neutral-600 dark:text-neutral-400">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-neutral-300 dark:bg-[#2a2a2a] inline-block" />
                    <span className="w-3 h-3 rounded-full bg-neutral-300 dark:bg-[#2a2a2a] inline-block" />
                    <span className="w-3 h-3 rounded-full bg-neutral-300 dark:bg-[#2a2a2a] inline-block" />
                    <span className="ml-2 font-semibold text-neutral-900 dark:text-neutral-200">dedsec-engine --status</span>
                  </div>
                  <span className="text-emerald-500 font-bold">READY</span>
                </div>
                <div className="space-y-2 text-neutral-600 dark:text-neutral-400">
                  <p className="text-neutral-900 dark:text-white">&gt; dedsec-orchestrator initialize</p>
                  <p className="text-neutral-500">[info] Scanned ./models_store ... 4 local GGUF models loaded</p>
                  <p className="text-neutral-500">[info] Probed Ollama runtime ... 127.0.0.1:11434 active</p>
                  <p className="text-neutral-500">[info] Indexed skills catalog ... 1,905 tactical skills ready</p>
                  <p className="text-emerald-600 dark:text-emerald-400">[success] Central Tool Registry: 7 real tools online (sandbox, terminal, files)</p>
                  <p className="text-neutral-500">[info] Failover circuit breaker: ARMED (auto-switch on HTTP 429/500/503)</p>
                  <p className="text-neutral-900 dark:text-white">&gt; DedSec AI Core Ready. Listening on native IPC & localhost:3000</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Skills Showcase Section */}
      <section id="skills" className="py-24 border-b border-neutral-200 dark:border-[#1f1f1f] bg-white dark:bg-[#000000]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-16 text-left">
            <div className="text-xs font-mono font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-3">
              SKILLS ECOSYSTEM
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-neutral-950 dark:text-white tracking-tight mb-4">
              1,905+ Tactical Skills Built Directly into the Runtime.
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400 text-base sm:text-lg">
              No generic web search loops. DedSec automatically maps incoming developer prompts to curated operational skills.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'Cybersecurity & Pentesting', count: '412 skills', desc: 'Vulnerability triage, memory forensics, exploit payload analysis, network audits.' },
              { title: 'Full-Stack Development', count: '528 skills', desc: 'React, Next.js, Rust Tauri, Node.js, WebSockets, database schema migrations.' },
              { title: 'Cloud & Infrastructure', count: '346 skills', desc: 'Docker, Kubernetes, Terraform, AWS/GCP, reverse proxy, air-gapped networking.' },
              { title: 'Systems & Hardware', count: '284 skills', desc: 'CUDA kernel tuning, memory leak diagnosis, assembly disassembly, GGUF quants.' },
              { title: 'Data & Machine Learning', count: '185 skills', desc: 'Fine-tuning datasets, embedding indexes, LoRA adapters, evaluation pipelines.' },
              { title: 'Autonomous Multi-Agent', count: '89 skills', desc: 'Self-annealing tasks, scratchpad ledgers, sub-agent spawning, multi-agent co-op.' },
              { title: 'Reverse Engineering', count: '43 skills', desc: 'Binary disassembly, protocol reversing, static decompilation, signature hashing.' },
              { title: 'Hardware Security', count: '18 skills', desc: 'Secure boot verification, TPM enclave secrets, air-gap isolation protocols.' }
            ].map((cat, idx) => (
              <div key={idx} className="p-5 rounded-xl border border-neutral-200 dark:border-[#222222] bg-neutral-50/70 dark:bg-[#080808] hover:border-neutral-400 dark:hover:border-[#383838] transition-colors shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-neutral-950 dark:text-white text-sm">{cat.title}</h4>
                  <span className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-[#141414] px-2 py-0.5 rounded border border-neutral-200 dark:border-[#222222]">
                    {cat.count}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">{cat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture & Comparison Table Section */}
      <section id="architecture" className="py-24 border-b border-neutral-200 dark:border-[#1f1f1f] bg-neutral-50/50 dark:bg-[#050505]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-16 text-left">
            <div className="text-xs font-mono font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-3">
              SYSTEM COMPARISON
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-neutral-950 dark:text-white tracking-tight mb-4">
              Architectural Sovereignty
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400 text-base sm:text-lg">
              Compare DedSec AI with legacy web chatbots and basic terminal tools.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-[#222222] shadow-sm">
            <table className="w-full text-left border-collapse bg-white dark:bg-[#080808]">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-[#1f1f1f] text-xs font-mono uppercase text-neutral-700 dark:text-neutral-400 bg-neutral-100/90 dark:bg-[#0c0c0c]">
                  <th className="p-4 sm:p-5">Capability</th>
                  <th className="p-4 sm:p-5 text-neutral-950 dark:text-white font-bold">DedSec AI (Native)</th>
                  <th className="p-4 sm:p-5">ChatGPT / Gemini</th>
                  <th className="p-4 sm:p-5">Ollama CLI</th>
                  <th className="p-4 sm:p-5">LM Studio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-[#1a1a1a] text-xs sm:text-sm">
                <tr className="hover:bg-neutral-50 dark:hover:bg-[#0e0e0e]">
                  <td className="p-4 sm:p-5 font-semibold text-neutral-900 dark:text-neutral-200">Local GGUF Offline Inference</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400 font-bold">YES (Native & Ollama)</td>
                  <td className="p-4 sm:p-5 text-neutral-500">NO (Cloud Only)</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400">YES (CLI only)</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400">YES</td>
                </tr>
                <tr className="hover:bg-neutral-50 dark:hover:bg-[#0e0e0e]">
                  <td className="p-4 sm:p-5 font-semibold text-neutral-900 dark:text-neutral-200">1,900+ Tactical Skills</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400 font-bold">YES (Auto-matched)</td>
                  <td className="p-4 sm:p-5 text-neutral-500">Limited (GPTs)</td>
                  <td className="p-4 sm:p-5 text-neutral-500">NO</td>
                  <td className="p-4 sm:p-5 text-neutral-500">NO</td>
                </tr>
                <tr className="hover:bg-neutral-50 dark:hover:bg-[#0e0e0e]">
                  <td className="p-4 sm:p-5 font-semibold text-neutral-900 dark:text-neutral-200">Battle Mode Arena & Co-op</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400 font-bold">YES (Side-by-Side)</td>
                  <td className="p-4 sm:p-5 text-neutral-500">NO</td>
                  <td className="p-4 sm:p-5 text-neutral-500">NO</td>
                  <td className="p-4 sm:p-5 text-neutral-500">NO</td>
                </tr>
                <tr className="hover:bg-neutral-50 dark:hover:bg-[#0e0e0e]">
                  <td className="p-4 sm:p-5 font-semibold text-neutral-900 dark:text-neutral-200">Autonomous Agent Loop & Tools</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400 font-bold">YES (Files, Shell, Sandbox)</td>
                  <td className="p-4 sm:p-5 text-neutral-500">Cloud Sandbox</td>
                  <td className="p-4 sm:p-5 text-neutral-500">NO</td>
                  <td className="p-4 sm:p-5 text-neutral-500">NO</td>
                </tr>
                <tr className="hover:bg-neutral-50 dark:hover:bg-[#0e0e0e]">
                  <td className="p-4 sm:p-5 font-semibold text-neutral-900 dark:text-neutral-200">Zero Telemetry & Private DB</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400 font-bold">YES (100% Local DB)</td>
                  <td className="p-4 sm:p-5 text-neutral-500">NO (Cloud Logs)</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400">YES</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400">YES</td>
                </tr>
                <tr className="hover:bg-neutral-50 dark:hover:bg-[#0e0e0e]">
                  <td className="p-4 sm:p-5 font-semibold text-neutral-900 dark:text-neutral-200">Cross-Platform Standalone Apps</td>
                  <td className="p-4 sm:p-5 text-emerald-600 dark:text-emerald-400 font-bold">Windows, Mac, Android</td>
                  <td className="p-4 sm:p-5 text-neutral-500">Windows/Mac</td>
                  <td className="p-4 sm:p-5 text-neutral-500">Terminal Only</td>
                  <td className="p-4 sm:p-5 text-neutral-500">Desktop Only</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Dedicated Native Download Hub */}
      <section id="downloads" className="py-24 border-b border-neutral-200 dark:border-[#1f1f1f] bg-white dark:bg-[#000000] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-[#262626] text-neutral-700 dark:text-neutral-300 text-xs font-mono font-medium mb-4">
              <Download className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
              <span>OFFICIAL NATIVE INSTALLERS</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-neutral-950 dark:text-white tracking-tight mb-4">
              Download DedSec AI Standalone
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400 text-base sm:text-lg">
              Run DedSec AI as a high-speed personal native application on your desktop or mobile device. 
              Zero browser overhead, system tray integration, offline-first.
            </p>
          </div>

          {/* 3-Column Native Platform Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Windows Card */}
            <div className={`p-8 rounded-3xl border ${detectedOs === 'windows' ? 'border-neutral-900 dark:border-neutral-400 bg-white dark:bg-[#0d0d0d] shadow-lg ring-1 ring-neutral-900/10 dark:ring-neutral-400/40' : 'border-neutral-200 dark:border-[#222222] bg-neutral-50/70 dark:bg-[#080808]'} flex flex-col justify-between hover:border-neutral-400 dark:hover:border-neutral-500 transition-all`}>
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-[#262626] flex items-center justify-center text-black dark:text-white">
                    <Laptop className="w-6 h-6" />
                  </div>
                  {detectedOs === 'windows' && (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-black text-white dark:bg-white dark:text-black">
                      YOUR SYSTEM
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-2xl font-bold text-neutral-950 dark:text-white">Windows</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    v1.0.1
                  </span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 mb-6 leading-relaxed">
                  Desktop executable with DirectML & NVIDIA CUDA hardware acceleration and background auto-update engine.
                </p>
                <div className="space-y-2 text-xs font-mono text-neutral-600 dark:text-neutral-400 mb-6 pb-6 border-b border-neutral-200 dark:border-[#1a1a1a]">
                  <div className="flex justify-between"><span>Installer:</span> <span className="text-neutral-900 dark:text-neutral-200">DedSec-AI-Setup-1.0.0.exe</span></div>
                  <div className="flex justify-between"><span>Architecture:</span> <span className="text-neutral-900 dark:text-neutral-200">x86_64 / ARM64</span></div>
                  <div className="flex justify-between"><span>OS Requirement:</span> <span className="text-neutral-900 dark:text-neutral-200">Windows 10 / 11</span></div>
                  <div className="flex justify-between"><span>Engine:</span> <span className="text-neutral-900 dark:text-neutral-200 font-semibold">Tauri v2 Native</span></div>
                </div>
              </div>
              <div>
                <button
                  id="btn-download-windows"
                  onClick={() => handleDownload('windows')}
                  className="w-full py-3.5 px-4 rounded-full font-semibold text-sm bg-black hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-black flex items-center justify-center gap-2 shadow-sm dark:shadow-[0_0_20px_rgba(255,255,255,0.15)] transition-all active:scale-95 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download for Windows (.exe)</span>
                </button>
                <div className="mt-3 flex items-center justify-between px-3 py-2 rounded-xl bg-neutral-100 dark:bg-[#0e0e0e] border border-neutral-200 dark:border-[#222222] text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
                  <span className="select-all">winget install DedSec.AI</span>
                  <button onClick={() => copyToClipboard('winget install DedSec.AI', 'cmd-win')} className="hover:text-black dark:hover:text-white cursor-pointer">
                    {copiedSnippet === 'cmd-win' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* macOS Card */}
            <div className={`p-8 rounded-3xl border ${detectedOs === 'mac' ? 'border-neutral-900 dark:border-neutral-400 bg-white dark:bg-[#0d0d0d] shadow-lg ring-1 ring-neutral-900/10 dark:ring-neutral-400/40' : 'border-neutral-200 dark:border-[#222222] bg-neutral-50/70 dark:bg-[#080808]'} flex flex-col justify-between hover:border-neutral-400 dark:hover:border-neutral-500 transition-all`}>
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-[#262626] flex items-center justify-center text-black dark:text-white">
                    <Apple className="w-6 h-6" />
                  </div>
                  {detectedOs === 'mac' && (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-black text-white dark:bg-white dark:text-black">
                      YOUR SYSTEM
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-2xl font-bold text-neutral-950 dark:text-white">macOS</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    v1.0.1
                  </span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 mb-6 leading-relaxed">
                  Universal DMG package for Apple Silicon (M1/M2/M3/M4) with Metal GPU acceleration and Intel x86_64.
                </p>
                <div className="space-y-2 text-xs font-mono text-neutral-600 dark:text-neutral-400 mb-6 pb-6 border-b border-neutral-200 dark:border-[#1a1a1a]">
                  <div className="flex justify-between"><span>Installer:</span> <span className="text-neutral-900 dark:text-neutral-200">DedSec-AI-1.0.0.dmg</span></div>
                  <div className="flex justify-between"><span>Architecture:</span> <span className="text-neutral-900 dark:text-neutral-200">Universal (M / Intel)</span></div>
                  <div className="flex justify-between"><span>OS Requirement:</span> <span className="text-neutral-900 dark:text-neutral-200">macOS 12.0+</span></div>
                  <div className="flex justify-between"><span>Engine:</span> <span className="text-neutral-900 dark:text-neutral-200 font-semibold">Tauri v2 Native</span></div>
                </div>
              </div>
              <div>
                <button
                  id="btn-download-mac"
                  onClick={() => handleDownload('mac')}
                  className="w-full py-3.5 px-4 rounded-full font-semibold text-sm bg-black hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-black flex items-center justify-center gap-2 shadow-sm dark:shadow-[0_0_20px_rgba(255,255,255,0.15)] transition-all active:scale-95 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download for macOS (.dmg)</span>
                </button>
                <div className="mt-3 flex items-center justify-between px-3 py-2 rounded-xl bg-neutral-100 dark:bg-[#0e0e0e] border border-neutral-200 dark:border-[#222222] text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
                  <span className="select-all">brew install --cask dedsec-ai</span>
                  <button onClick={() => copyToClipboard('brew install --cask dedsec-ai', 'cmd-mac')} className="hover:text-black dark:hover:text-white cursor-pointer">
                    {copiedSnippet === 'cmd-mac' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Android Card */}
            <div className={`p-8 rounded-3xl border ${detectedOs === 'android' ? 'border-neutral-900 dark:border-neutral-400 bg-white dark:bg-[#0d0d0d] shadow-lg ring-1 ring-neutral-900/10 dark:ring-neutral-400/40' : 'border-neutral-200 dark:border-[#222222] bg-neutral-50/70 dark:bg-[#080808]'} flex flex-col justify-between hover:border-neutral-400 dark:hover:border-neutral-500 transition-all`}>
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-[#262626] flex items-center justify-center text-black dark:text-white">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  {detectedOs === 'android' && (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-black text-white dark:bg-white dark:text-black">
                      YOUR SYSTEM
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-2xl font-bold text-neutral-950 dark:text-white">Android</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    v1.0.1
                  </span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 mb-6 leading-relaxed">
                  Standalone APK with on-device lightweight LLM inference, encrypted SQLite session store, and flight mode.
                </p>
                <div className="space-y-2 text-xs font-mono text-neutral-600 dark:text-neutral-400 mb-6 pb-6 border-b border-neutral-200 dark:border-[#1a1a1a]">
                  <div className="flex justify-between"><span>Package:</span> <span className="text-neutral-900 dark:text-neutral-200">DedSec-AI-Mobile-1.0.0.apk</span></div>
                  <div className="flex justify-between"><span>Architecture:</span> <span className="text-neutral-900 dark:text-neutral-200">ARM64-v8a</span></div>
                  <div className="flex justify-between"><span>OS Requirement:</span> <span className="text-neutral-900 dark:text-neutral-200">Android 10.0+</span></div>
                  <div className="flex justify-between"><span>Engine:</span> <span className="text-neutral-900 dark:text-neutral-200 font-semibold">Tauri v2 Mobile</span></div>
                </div>
              </div>
              <div>
                <button
                  id="btn-download-android"
                  onClick={() => handleDownload('android')}
                  className="w-full py-3.5 px-4 rounded-full font-semibold text-sm bg-black hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-black flex items-center justify-center gap-2 shadow-sm dark:shadow-[0_0_20px_rgba(255,255,255,0.15)] transition-all active:scale-95 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download for Android (.apk)</span>
                </button>
                <div className="mt-3 flex items-center justify-between px-3 py-2 rounded-xl bg-neutral-100 dark:bg-[#0e0e0e] border border-neutral-200 dark:border-[#222222] text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
                  <span className="select-all">adb install dedsec-mobile.apk</span>
                  <button onClick={() => copyToClipboard('adb install dedsec-mobile.apk', 'cmd-and')} className="hover:text-black dark:hover:text-white cursor-pointer">
                    {copiedSnippet === 'cmd-and' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Minimalist Footer */}
      <footer className="border-t border-neutral-200 dark:border-[#1f1f1f] bg-neutral-50 dark:bg-[#000000] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2">
              <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="flex items-center gap-2.5 mb-4 group cursor-pointer text-left focus:outline-none"
              >
                <svg viewBox="0 0 115 100" className="w-5 h-4 fill-black dark:fill-white">
                  <path d="M57.5 0 115 100H0z" />
                </svg>
                <span className="font-extrabold text-neutral-950 dark:text-white tracking-widest text-sm">
                  DEDSEC
                </span>
              </button>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-sm leading-relaxed mb-4">
                The sovereign AI runtime for local and cloud models. Complete data independence, zero external telemetry, and autonomous execution.
              </p>
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>All Sovereign Systems Operational</span>
              </div>
            </div>

            <div>
              <h5 className="text-xs font-mono uppercase text-neutral-500 dark:text-neutral-400 mb-4">Product</h5>
              <ul className="space-y-2.5 text-xs text-neutral-600 dark:text-neutral-400 font-medium">
                <li><button onClick={handleLaunchClick} className="hover:text-black dark:hover:text-white transition-colors cursor-pointer">Launch Workspace</button></li>
                <li><a href="#features" className="hover:text-black dark:hover:text-white transition-colors">Features</a></li>
                <li><a href="#models" className="hover:text-black dark:hover:text-white transition-colors">Models Catalog</a></li>
                <li><a href="#skills" className="hover:text-black dark:hover:text-white transition-colors">1,900+ Skills</a></li>
                <li><a href="#downloads" className="hover:text-black dark:hover:text-white transition-colors">Download App</a></li>
              </ul>
            </div>

            <div>
              <h5 className="text-xs font-mono uppercase text-neutral-500 dark:text-neutral-400 mb-4">Platforms</h5>
              <ul className="space-y-2.5 text-xs text-neutral-600 dark:text-neutral-400 font-medium">
                <li><button onClick={() => handleDownload('windows')} className="hover:text-black dark:hover:text-white transition-colors cursor-pointer">Windows (.exe)</button></li>
                <li><button onClick={() => handleDownload('mac')} className="hover:text-black dark:hover:text-white transition-colors cursor-pointer">macOS (.dmg)</button></li>
                <li><button onClick={() => handleDownload('android')} className="hover:text-black dark:hover:text-white transition-colors cursor-pointer">Android (.apk)</button></li>
                <li><a href="#downloads" className="hover:text-black dark:hover:text-white transition-colors">Tauri v2 Native</a></li>
                <li><a href="#downloads" className="hover:text-black dark:hover:text-white transition-colors">Auto-Update Engine</a></li>
              </ul>
            </div>

            <div>
              <h5 className="text-xs font-mono uppercase text-neutral-500 dark:text-neutral-400 mb-4">Security</h5>
              <ul className="space-y-2.5 text-xs text-neutral-600 dark:text-neutral-400 font-medium">
                <li><a href="#architecture" className="hover:text-black dark:hover:text-white transition-colors">Air-Gapped Policy</a></li>
                <li><a href="#architecture" className="hover:text-black dark:hover:text-white transition-colors">Zero Telemetry</a></li>
                <li><a href="#architecture" className="hover:text-black dark:hover:text-white transition-colors">Encrypted DB</a></li>
                <li><a href="#architecture" className="hover:text-black dark:hover:text-white transition-colors">PBKDF2 Vault</a></li>
                <li><a href="#architecture" className="hover:text-black dark:hover:text-white transition-colors">Open Source Architecture</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-neutral-200 dark:border-[#1a1a1a] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500 font-mono">
            <div>
              &copy; {new Date().getFullYear()} DedSec AI. All rights reserved.
            </div>
            <div className="flex items-center gap-6">
              <a href="#features" className="hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors">Privacy</a>
              <a href="#architecture" className="hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors">Terms</a>
              <button onClick={() => { setAuthError(null); setIsAuthModalOpen(true); }} className="hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors cursor-pointer">Log In</button>
            </div>
          </div>
        </div>
      </footer>

      {/* 3D Robot Autonomous Cyber Intelligence AuthGate Modal */}
      {isAuthModalOpen && (
        <AuthGate
          onClose={() => setIsAuthModalOpen(false)}
          onLoginSuccess={(user) => {
            setIsAuthModalOpen(false);
            onLoginSuccess(user);
            onEnterApp();
          }}
          initialMessage={authError || 'Please sign in or create an account to access the sovereign workspace.'}
        />
      )}
    </div>
  );
};
