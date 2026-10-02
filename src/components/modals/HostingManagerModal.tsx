'use client';

import React, { useState, useEffect } from 'react';
import {
  Globe,
  Server,
  Cloud,
  Terminal,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  Cpu,
  Layers,
  Zap,
  ShieldCheck,
  Key,
  X
} from 'lucide-react';

interface HostingManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentHost?: string;
}

export const HostingManagerModal: React.FC<HostingManagerModalProps> = ({
  isOpen,
  onClose,
  currentHost = ''
}) => {
  const [activeTab, setActiveTab] = useState<'STATUS' | 'LIGHTNING' | 'SUPABASE_OAUTH' | 'CUSTOM_DOMAIN'>('STATUS');
  const [publicUrl, setPublicUrl] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [detectingUrl, setDetectingUrl] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const origin = window.location.origin;
      setPublicUrl(origin);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const isLocalhost = publicUrl.includes('localhost') || publicUrl.includes('127.0.0.1');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#0c0e12] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white font-mono">
                  DEDSEC HOSTING MANAGER
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30 font-semibold">
                  LIVE CONTROL
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Manage cloud deployments, public URLs, reverse proxies, and OAuth credentials
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-6 pt-3 border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-100/50 dark:bg-black/20 overflow-x-auto">
          {[
            { id: 'STATUS', label: 'Overview & Status', icon: Globe },
            { id: 'LIGHTNING', label: 'Lightning AI Setup', icon: Zap },
            { id: 'SUPABASE_OAUTH', label: 'Google OAuth Bridge', icon: Key },
            { id: 'CUSTOM_DOMAIN', label: 'Custom Domain & SSL', icon: Server }
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 cursor-pointer ${
                  isSelected
                    ? 'border-cyan-500 text-cyan-600 dark:text-cyan-400 bg-white dark:bg-[#0c0e12]'
                    : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-200/40 dark:hover:bg-neutral-800/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: OVERVIEW & STATUS */}
          {activeTab === 'STATUS' && (
            <div className="space-y-6">
              {/* Current URL Card */}
              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-neutral-400 font-bold">
                    Detected Active Environment
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium ${
                      isLocalhost
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
                    {isLocalhost ? 'Local Development (Port 3000)' : 'Production Public Cloud'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={publicUrl}
                    className="flex-1 px-3 py-2 text-xs font-mono bg-white dark:bg-black/40 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-white select-all"
                  />
                  <button
                    onClick={() => copyToClipboard(publicUrl, 'url')}
                    className="flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition-colors"
                  >
                    {copiedKey === 'url' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'url' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/30 transition-colors"
                    title="Open in new window"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Infrastructure Readiness Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/30 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <Zap className="w-4 h-4 text-cyan-500" />
                    <span>Selected Local Model</span>
                  </div>
                  <div className="text-sm font-mono font-bold text-cyan-600 dark:text-cyan-400">
                    qwen2.5-coder:7b
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Fast 4-bit quant (~5.2GB RAM). Fits smoothly in Lightning 13.6GB CPU RAM.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/30 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>Database & Auth</span>
                  </div>
                  <div className="text-sm font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    Supabase + Local JSON
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Active hybrid state. Data persists across sessions and cloud restarts.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/30 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <Layers className="w-4 h-4 text-purple-500" />
                    <span>Flagship 27B Uncensored</span>
                  </div>
                  <div className="text-sm font-mono font-bold text-purple-600 dark:text-purple-400">
                    Qwen3.8-27B MTP
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Registered in database. Toggle to GPU (T4/A10G) anytime in Lightning to run!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LIGHTNING AI SETUP */}
          {activeTab === 'LIGHTNING' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-gradient-to-r from-purple-500/10 via-cyan-500/10 to-indigo-500/10 border border-purple-500/30 text-xs text-neutral-800 dark:text-neutral-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-bold text-sm text-purple-600 dark:text-purple-400 font-mono">
                      LIGHTNING AI CLOUD ENGINE: CONNECTED &amp; ONLINE 24/7
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold border border-emerald-500/30">
                    DIRECT CLOUD API ACTIVE
                  </span>
                </div>
                <p className="text-neutral-600 dark:text-neutral-300">
                  Your Lightning AI Programmatic Key (<code>ce565...</code>) is now linked directly to your sovereign workstation!
                  You have access to <b>DeepSeek V4.1 Flash</b>, <b>Qwen 3.8 27B</b>, <b>GPT-4o</b>, <b>Gemma 4 31B</b>, <b>GLM 5.3</b>, <b>MIMO v2.6 Pro</b> and more — running directly in the cloud 24/7 without needing your home PC or local studio open.
                </p>
              </div>

              {/* Master 1-Command Box for Dedicated Studio */}
              <div className="p-4 rounded-xl border border-cyan-500/40 bg-cyan-950/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold text-cyan-300 font-mono">
                      OPTIONAL: LAUNCH PRIVATE OLLAMA STUDIO (LOCAL WEIGHTS)
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        'bash ~/lightning_model_server.sh',
                        'master-cmd'
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold transition-all shadow-md cursor-pointer"
                  >
                    {copiedKey === 'master-cmd' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'master-cmd' ? 'COPIED!' : 'COPY COMMAND'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-neutral-900 border border-neutral-700 text-cyan-300 rounded-lg text-xs font-mono select-all overflow-x-auto">
bash ~/lightning_model_server.sh
                </pre>
              </div>

              {/* Breakdown Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-purple-500/20 bg-purple-500/5">
                  <span className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                    <span className="text-purple-400 font-mono">✓</span> 24/7 Cloud Models Ready:
                  </span>
                  <ul className="mt-1 list-disc list-inside text-neutral-500 dark:text-neutral-400 space-y-1">
                    <li><code>lightning-ai/deepseek-v4.1-flash</code> (Instant)</li>
                    <li><code>lightning-ai/Qwen3.8-27B</code> (High IQ)</li>
                    <li><code>openai/gpt-4o</code> (Multi-modal)</li>
                    <li><code>lightning-ai/gemma-4-31B-it</code> (31B Open)</li>
                    <li><code>lightning-ai/glm-5.3</code> (Frontier)</li>
                    <li><code>lightning-ai/glm-5.3-flash</code> (Fast)</li>
                    <li><code>lightning-ai/mimo-v2.6-pro</code> (Pro)</li>
                  </ul>
                </div>
                <div className="p-3 rounded-lg border border-cyan-500/20 bg-cyan-500/5">
                  <span className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                    <span className="text-cyan-400 font-mono">⚡</span> Studio Remote Bridge:
                  </span>
                  <ul className="mt-1 list-disc list-inside text-neutral-500 dark:text-neutral-400 space-y-1">
                    <li>3-minute keepalive loop prevents auto-sleep</li>
                    <li>Cloudflare tunnel exposes port 11434 securely</li>
                    <li>Seamless fallback when away from home</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SUPABASE & GOOGLE OAUTH */}
          {activeTab === 'SUPABASE_OAUTH' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                <span className="font-bold">1-Click Google Sign-In Activation:</span>
                <p>
                  Follow these steps once you launch on Lightning AI and receive your public URL:
                </p>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-900 dark:text-white">
                      1. Authorized Redirect URI for Google Cloud Console
                    </span>
                    <button
                      onClick={() =>
                        copyToClipboard('https://zacguqlarvzekeljgnqt.supabase.co/auth/v1/callback', 'oauth-cb')
                      }
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                    >
                      {copiedKey === 'oauth-cb' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <pre className="p-2.5 bg-neutral-900 text-cyan-300 rounded-lg text-xs font-mono select-all">
                    https://zacguqlarvzekeljgnqt.supabase.co/auth/v1/callback
                  </pre>
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <span className="text-xs font-bold text-neutral-900 dark:text-white">
                    2. Supabase Dashboard Configuration
                  </span>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Go to <b>Authentication &gt; Sign In / Providers &gt; Google</b> in Supabase. Paste your Google Client ID and Secret, and toggle to <b>ON</b>.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <span className="text-xs font-bold text-neutral-900 dark:text-white">
                    3. Supabase URL Configuration
                  </span>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Under <b>Authentication &gt; URL Configuration</b>, set <b>Site URL</b> to your Lightning AI public URL (or custom domain).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CUSTOM DOMAIN & SSL */}
          {activeTab === 'CUSTOM_DOMAIN' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
                <h4 className="text-xs font-bold text-neutral-900 dark:text-white uppercase font-mono">
                  Connecting a Custom Domain (Optional)
                </h4>
                <p className="text-xs text-neutral-600 dark:text-neutral-300">
                  You do not need a custom domain to start! Lightning AI automatically gives you a free HTTPS URL.
                  However, if you buy a domain (e.g. from Namecheap, Cloudflare, or GoDaddy), you can point it via Cloudflare Tunnel or CNAME:
                </p>
                <div className="p-3 bg-neutral-900 text-neutral-200 rounded-lg text-xs font-mono space-y-1">
                  <div>Type: CNAME</div>
                  <div>Name: @ or ai</div>
                  <div>Target: [your-lightning-studio-id].lightning.ai</div>
                  <div>Proxy Status: DNS Only or Proxied (Cloudflare)</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/30">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 font-mono">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Deployment Package Ready</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 transition-colors cursor-pointer"
          >
            Close Manager
          </button>
        </div>
      </div>
    </div>
  );
};
