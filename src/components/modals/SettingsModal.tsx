'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Sparkles,
  Volume2,
  Mic,
  Server,
  Key,
  Database,
  Shield,
  Search,
  Check,
  Loader2,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Copy,
  CheckCheck,
  Trash2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Sliders,
  Play,
  Pause,
  Zap,
  HardDrive,
  Edit2,
  Cloud,
  BarChart2,
  Activity,
  Gauge,
  RotateCcw,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  Cpu,
  Download,
  Laptop,
  Apple,
  Smartphone,
  Globe
} from 'lucide-react';
import { Provider, DetectedModel, ModelRecord } from '@/lib/types';
import { VirtualApiKey, ModelTokenUsage } from '@/lib/gateway/virtual-keys';
import { DedsecBrand } from '../ui/DedsecBrand';
import { MfaSetupModal } from './MfaSetupModal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeModelId?: string;
  models?: ModelRecord[];
  onModelSelected?: (modelId: string) => void;
  onRefreshModels?: () => void;
  onOpenUpdates?: () => void;
  onGoToLanding?: () => void;
}

export const ACCENT_COLORS = [
  { id: 'default', name: 'Default', color: '#6b7280' },
  { id: 'blue', name: 'Blue', color: '#3b82f6' },
  { id: 'green', name: 'Green', color: '#10b981' },
  { id: 'yellow', name: 'Yellow', color: '#eab308' },
  { id: 'pink', name: 'Pink', color: '#ec4899' },
  { id: 'orange', name: 'Orange', color: '#f97316' },
  { id: 'purple', name: 'Purple', color: '#a855f7' },
  { id: 'white', name: 'White', color: '#ffffff' }
];

export const VOICE_OPTIONS = [
  { id: 'breeze', name: 'Breeze', description: 'Animated, earnest, warm' },
  { id: 'cove', name: 'Cove', description: 'Calm, straightforward, grounded' },
  { id: 'ember', name: 'Ember', description: 'Confident, optimistic, expressive' },
  { id: 'juniper', name: 'Juniper', description: 'Open, upbeat, conversational' },
  { id: 'sky', name: 'Sky', description: 'Dynamic, clear, articulate' }
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  activeModelId,
  models,
  onModelSelected,
  onRefreshModels,
  onOpenUpdates,
  onGoToLanding
}) => {
  const [activeTab, setActiveTab] = useState<
    'GENERAL' | 'SKILLS' | 'VOICE' | 'PROVIDERS' | 'VIRTUAL_KEYS' | 'TOKENS' | 'DATA' | 'SECURITY'
  >('GENERAL');
  const [navSearch, setNavSearch] = useState('');

  const currentActiveModel = models?.find((m) => m.id === activeModelId);
  const isAuto = activeModelId === 'auto-agent';
  const isCloud = currentActiveModel ? !currentActiveModel.isLocal : false;

  // General Settings State (matches Image 5)
  const [appearance, setAppearance] = useState<'system' | 'light' | 'dark'>('light');
  const [contrast, setContrast] = useState<'default' | 'high'>('default');
  const [accentColor, setAccentColor] = useState('default');
  const [isAccentMenuOpen, setIsAccentMenuOpen] = useState(false);
  const [language, setLanguage] = useState('Auto-detect');
  const [higherIntelligence, setHigherIntelligence] = useState(true);
  const [floatingDockEnabled, setFloatingDockEnabled] = useState(true);
  const [generalNotice, setGeneralNotice] = useState<string | null>(null);
  const [isMfaModalOpen, setIsMfaModalOpen] = useState(false);
  const [isMfaEnabled, setIsMfaEnabled] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('dedsec_floating_dock_enabled');
      if (saved !== null) {
        setFloatingDockEnabled(saved !== 'false');
      }
    }
  }, []);

  const notifyChange = (msg: string) => {
    setGeneralNotice(msg);
    setTimeout(() => setGeneralNotice(null), 2500);
  };

  const handleAppearanceChange = (mode: 'system' | 'light' | 'dark') => {
    setAppearance(mode);
    try {
      localStorage.setItem('dedsec_appearance', mode);
      const isDark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      notifyChange(`Appearance set to ${mode}`);
    } catch {}
  };

  const handleContrastChange = (mode: 'default' | 'high') => {
    setContrast(mode);
    try {
      localStorage.setItem('dedsec_contrast', mode);
      if (mode === 'high') {
        document.documentElement.classList.add('high-contrast');
      } else {
        document.documentElement.classList.remove('high-contrast');
      }
      notifyChange(`Contrast set to ${mode}`);
    } catch {}
  };

  const handleAccentChange = (id: string) => {
    setAccentColor(id);
    try {
      localStorage.setItem('dedsec_accent', id);
      document.documentElement.setAttribute('data-accent', id);
      document.body.setAttribute('data-accent', id);
      document.documentElement.style.removeProperty('--accent-color');
      document.documentElement.style.removeProperty('--accent-primary');
      const found = ACCENT_COLORS.find((c) => c.id === id);
      if (found) {
        notifyChange(`Accent color set to ${found.name}`);
      }
      window.dispatchEvent(new CustomEvent('accent-changed', { detail: id }));
    } catch {}
  };

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    try {
      localStorage.setItem('dedsec_language', lang);
      notifyChange(`Language set to ${lang}`);
    } catch {}
  };

  const handleHigherIntelligenceChange = (val: boolean) => {
    setHigherIntelligence(val);
    try {
      localStorage.setItem('dedsec_higher_intelligence', String(val));
      notifyChange(`Higher intelligence ${val ? 'enabled' : 'disabled'}`);
    } catch {}
  };

  // Restore settings on initial load
  useEffect(() => {
    try {
      const savedAppearance = localStorage.getItem('dedsec_appearance') as 'system' | 'light' | 'dark' | null;
      if (savedAppearance) {
        setAppearance(savedAppearance);
        const isDark = savedAppearance === 'dark' || (savedAppearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        if (isDark) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }

      const savedContrast = localStorage.getItem('dedsec_contrast') as 'default' | 'high' | null;
      if (savedContrast) {
        setContrast(savedContrast);
        if (savedContrast === 'high') {
          document.documentElement.classList.add('high-contrast');
        } else {
          document.documentElement.classList.remove('high-contrast');
        }
      }

      const savedAccent = localStorage.getItem('dedsec_accent') || 'default';
      setAccentColor(savedAccent);
      document.documentElement.setAttribute('data-accent', savedAccent);
      document.body.setAttribute('data-accent', savedAccent);
      document.documentElement.style.removeProperty('--accent-color');
      document.documentElement.style.removeProperty('--accent-primary');

      const savedMfa = localStorage.getItem('dedsec_mfa_enabled') === 'true';
      setIsMfaEnabled(savedMfa);

      const savedLang = localStorage.getItem('dedsec_language');
      if (savedLang) setLanguage(savedLang);

      const savedHI = localStorage.getItem('dedsec_higher_intelligence');
      if (savedHI !== null) setHigherIntelligence(savedHI === 'true');
    } catch {}
  }, []);

  // Skills State
  interface SkillItem {
    id: string;
    name: string;
    category: string;
    description: string;
    whatItDoes: string;
    whenToUse: string;
    isEnabled: boolean;
  }
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [skillSearch, setSkillSearch] = useState('');
  const [loadingSkills, setLoadingSkills] = useState(false);

  // Voice Assistant State
  const [selectedVoice, setSelectedVoice] = useState('cove');
  const [voiceSpeechEnabled, setVoiceSpeechEnabled] = useState(false);
  const [voiceSpeed, setVoiceSpeed] = useState(1.0);
  const [voiceTone, setVoiceTone] = useState('conversational');
  const [isPlayingVoiceSample, setIsPlayingVoiceSample] = useState(false);

  // Providers & API Keys State
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [testStatus, setTestStatus] = useState<Record<string, { testing: boolean; result?: string; success?: boolean }>>({});
  const [syncStatus, setSyncStatus] = useState<Record<string, { syncing: boolean; result?: string; success?: boolean; count?: number }>>({});
  const [wakeStatus, setWakeStatus] = useState<Record<string, { waking: boolean; result?: string; success?: boolean; modelsCount?: number; latencyMs?: number }>>({});
  const [detectingStatus, setDetectingStatus] = useState<Record<string, { detecting: boolean; count?: number; error?: string }>>({});
  const [editingKey, setEditingKey] = useState<Record<string, string>>({});
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  // Custom 3rd Party Provider form state
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customBaseUrl, setCustomBaseUrl] = useState('');
  const [customApiKey, setCustomApiKey] = useState('');

  // Provider Editing & Filter State
  const [editingProviderId, setEditingProviderId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editBaseUrl, setEditBaseUrl] = useState('');
  const [editType, setEditType] = useState('openai-compatible');
  const [editApiKey, setEditApiKey] = useState('');
  const [providerSearch, setProviderSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState<'all' | 'active' | 'deactivated'>('all');
  const [expandedProviderModels, setExpandedProviderModels] = useState<Record<string, boolean>>({});
  const [providerModelSearch, setProviderModelSearch] = useState<Record<string, string>>({});
  const [togglingProviderId, setTogglingProviderId] = useState<string | null>(null);

  // Virtual Keys & Token Manager State
  const [virtualKeys, setVirtualKeys] = useState<VirtualApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyPurpose, setNewKeyPurpose] = useState<'coding' | 'security' | 'reasoning' | 'fast_copilot' | 'general'>('coding');
  const [detectedPreview, setDetectedPreview] = useState<{
    purpose: string;
    modelId: string;
    modelName: string;
    providerName: string;
    score: number;
    reason: string;
  } | null>(null);
  const [loadingDetection, setLoadingDetection] = useState(false);
  const [newKeyTokenLimit, setNewKeyTokenLimit] = useState<number>(500000);
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [isGeneratingKey, setIsGeneratingKey] = useState(false);
  const [editingLimitId, setEditingLimitId] = useState<string | null>(null);
  const [customLimitInput, setCustomLimitInput] = useState<string>('500000');
  const [expandedKeyUsage, setExpandedKeyUsage] = useState<Record<string, boolean>>({});
  const [analyticsScope, setAnalyticsScope] = useState<'all' | 'ide'>('all');
  const [tokenModelSearch, setTokenModelSearch] = useState('');
  const [aggregateUsage, setAggregateUsage] = useState<{
    totalTokens: number;
    promptTokens: number;
    completionTokens: number;
    requestCount: number;
    activeModels: ModelTokenUsage[];
    ideKeysUsage?: {
      totalTokens: number;
      promptTokens: number;
      completionTokens: number;
      requestCount: number;
      activeModels: ModelTokenUsage[];
    };
  }>({
    totalTokens: 0,
    promptTokens: 0,
    completionTokens: 0,
    requestCount: 0,
    activeModels: []
  });

  // Local Brain Status
  const [localBrainInfo, setLocalBrainInfo] = useState<{
    modelName: string;
    hasMmproj: boolean;
    mmprojName?: string;
    online: boolean;
  }>({
    modelName: 'Gemma-4-E2B-Uncensored-HauhauCS-Aggressive-Q6_K_P.gguf',
    hasMmproj: true,
    mmprojName: 'mmproj-Gemma-4-E2B-Uncensored-HauhauCS-Aggressive-f16.gguf',
    online: true
  });

  const fetchProviders = async () => {
    setLoadingProviders(true);
    try {
      const res = await fetch('/api/providers');
      const data = await res.json();
      setProviders(data.providers || []);
    } catch {
      // fallback
    } finally {
      setLoadingProviders(false);
    }
  };

  const fetchSkills = async () => {
    setLoadingSkills(true);
    try {
      const res = await fetch('/api/skills');
      const data = await res.json();
      setSkills(data.skills || []);
    } catch {
      // fallback
    } finally {
      setLoadingSkills(false);
    }
  };

  const fetchVirtualKeys = async () => {
    try {
      const res = await fetch('/api/gateway/keys');
      const data = await res.json();
      setVirtualKeys(data.keys || []);
      if (data.aggregateUsage) {
        setAggregateUsage({
          totalTokens: data.aggregateUsage.totalTokens ?? 0,
          promptTokens: data.aggregateUsage.promptTokens ?? 0,
          completionTokens: data.aggregateUsage.completionTokens ?? 0,
          requestCount: data.aggregateUsage.requestCount ?? 0,
          activeModels: data.aggregateUsage.activeModels ?? [],
          ideKeysUsage: data.aggregateUsage.ideKeysUsage
        });
      }
    } catch (err) {
      console.error('Error fetching virtual keys:', err);
    }
  };

  const fetchDetectionPreview = async (purpose: string) => {
    setLoadingDetection(true);
    try {
      const res = await fetch(`/api/gateway/keys?detectPurpose=${purpose}`);
      const data = await res.json();
      if (data.detected) {
        setDetectedPreview(data.detected);
      }
    } catch (err) {
      console.warn('Error detecting best model:', err);
    } finally {
      setLoadingDetection(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchProviders();
      fetchSkills();
      fetchVirtualKeys();
      fetchDetectionPreview(newKeyPurpose);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleSkill = async (skillId: string, currentEnabled: boolean) => {
    const nextState = !currentEnabled;
    setSkills((prev) => prev.map((s) => (s.id === skillId ? { ...s, isEnabled: nextState } : s)));
    try {
      await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillId, isEnabled: nextState })
      });
    } catch {
      // rollback if failed
      setSkills((prev) => prev.map((s) => (s.id === skillId ? { ...s, isEnabled: currentEnabled } : s)));
    }
  };

  const handlePlayVoiceSample = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    setIsPlayingVoiceSample(true);
    window.speechSynthesis.cancel();

    const text = `Hello Rishi, I am Dedsec, your AI assistant. Voice synthesis is operational at ${voiceSpeed}x speed with a ${voiceTone} personality.`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = voiceSpeed;
    utterance.onend = () => setIsPlayingVoiceSample(false);
    utterance.onerror = () => setIsPlayingVoiceSample(false);

    window.speechSynthesis.speak(utterance);
  };

  const handleTestProvider = async (provider: Provider) => {
    setTestStatus((prev) => ({ ...prev, [provider.id]: { testing: true, result: undefined } }));
    const rawKey = editingKey[provider.id] || (editingProviderId === provider.id ? editApiKey : undefined);
    try {
      const res = await fetch(`/api/providers?id=${provider.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: rawKey })
      });
      const data = await res.json();
      setTestStatus((prev) => ({
        ...prev,
        [provider.id]: {
          testing: false,
          result: data.message || (data.success ? 'Connected successfully' : 'Connection failed'),
          success: Boolean(data.success)
        }
      }));
      fetchProviders();
      if (data.success) {
        onRefreshModels?.();
      }
    } catch {
      setTestStatus((prev) => ({
        ...prev,
        [provider.id]: { testing: false, result: 'Connection failed: network error', success: false }
      }));
    }
  };

  const handleSyncProvider = async (provider: Provider) => {
    setSyncStatus((prev) => ({ ...prev, [provider.id]: { syncing: true, result: undefined } }));
    try {
      const res = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync', id: provider.id })
      });
      const data = await res.json();
      setSyncStatus((prev) => ({
        ...prev,
        [provider.id]: {
          syncing: false,
          result: data.success ? `Synced ${data.count} models into workspace` : (data.error || 'Sync failed'),
          success: Boolean(data.success),
          count: data.count
        }
      }));
      if (data.success) {
        onRefreshModels?.();
        fetchProviders();
      }
    } catch {
      setSyncStatus((prev) => ({
        ...prev,
        [provider.id]: { syncing: false, result: 'Network error during sync', success: false }
      }));
    }
  };

  const handleWakeProvider = async (provider: Provider) => {
    setWakeStatus((prev) => ({ ...prev, [provider.id]: { waking: true, result: undefined } }));
    try {
      const res = await fetch('/api/providers/wake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId: provider.id, action: 'warm', modelName: 'lightning-ai/deepseek-v4.1-flash' })
      });
      const data = await res.json();
      setWakeStatus((prev) => ({
        ...prev,
        [provider.id]: {
          waking: false,
          result: data.message || (data.success ? 'Lightning AI is ONLINE' : 'Wake failed'),
          success: Boolean(data.success),
          modelsCount: data.modelsCount,
          latencyMs: data.latencyMs
        }
      }));
      if (data.success) {
        fetchProviders();
      }
    } catch {
      setWakeStatus((prev) => ({
        ...prev,
        [provider.id]: { waking: false, result: 'Network error — could not reach Lightning AI', success: false }
      }));
    }
  };

  const startEditProvider = (p: Provider) => {
    setEditingProviderId(p.id);
    setEditName(p.name);
    setEditBaseUrl(p.baseUrl);
    setEditType(p.type);
    setEditApiKey('');
  };

  const handleSaveProviderEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProviderId) return;
    try {
      const res = await fetch(`/api/providers?id=${editingProviderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          baseUrl: editBaseUrl.trim(),
          type: editType,
          apiKey: editApiKey.trim() || undefined
        })
      });
      if (res.ok) {
        setEditingProviderId(null);
        fetchProviders();
        onRefreshModels?.();
      }
    } catch (err) {
      console.error('Failed to update provider:', err);
    }
  };

  const handleSaveApiKey = async (providerId: string) => {
    const rawKey = editingKey[providerId];
    if (rawKey === undefined) return;
    try {
      const res = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: providerId, apiKey: rawKey })
      });
      if (res.ok) {
        setSaveSuccess(providerId);
        setTimeout(() => setSaveSuccess(null), 3000);
        setEditingKey((prev) => {
          const next = { ...prev };
          delete next[providerId];
          return next;
        });
        fetchProviders();
        onRefreshModels?.();
      }
    } catch (err) {
      console.error('Failed to save API key:', err);
    }
  };

  const handleSaveCustomProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !customBaseUrl.trim()) return;
    try {
      const res = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: customName.trim(),
          baseUrl: customBaseUrl.trim(),
          apiKey: customApiKey.trim(),
          type: 'openai-compatible'
        })
      });
      if (res.ok) {
        setShowAddCustom(false);
        setCustomName('');
        setCustomBaseUrl('');
        setCustomApiKey('');
        fetchProviders();
        onRefreshModels?.();
      }
    } catch (err) {
      console.error('Failed to add custom provider:', err);
    }
  };

  const handleDeleteProvider = async (providerId: string) => {
    try {
      const res = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: providerId })
      });
      if (res.ok) {
        fetchProviders();
        onRefreshModels?.();
      }
    } catch (err) {
      console.error('Failed to delete provider:', err);
    }
  };

  const handleToggleProviderActive = async (providerId: string, currentEnabled: boolean) => {
    setTogglingProviderId(providerId);
    try {
      const nextState = !currentEnabled;
      const res = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggleActive', id: providerId, isEnabled: nextState })
      });
      if (res.ok) {
        setProviders((prev) =>
          prev.map((p) => (p.id === providerId ? { ...p, isEnabled: nextState } : p))
        );
        fetchProviders();
        onRefreshModels?.();
      }
    } catch (err) {
      console.error('Failed to toggle provider status:', err);
    } finally {
      setTogglingProviderId(null);
    }
  };

  const toggleModelExpansion = (providerId: string) => {
    setExpandedProviderModels((prev) => ({
      ...prev,
      [providerId]: !prev[providerId]
    }));
  };

  const handleCreateVirtualKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setIsGeneratingKey(true);
    try {
      const res = await fetch('/api/gateway/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newKeyName.trim(),
          tokenLimit: Number(newKeyTokenLimit) || 0,
          purpose: newKeyPurpose
        })
      });
      const data = await res.json();
      if (data.rawSecret) {
        setCreatedSecret(data.rawSecret);
        setNewKeyName('');
        fetchVirtualKeys();
      }
    } catch (err) {
      console.error('Failed to create key:', err);
    } finally {
      setIsGeneratingKey(false);
    }
  };

  const handleToggleKeyActive = async (key: VirtualApiKey) => {
    try {
      await fetch('/api/gateway/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key.id, isActive: !key.isActive })
      });
      fetchVirtualKeys();
    } catch (err) {
      console.error('Failed to toggle key status:', err);
    }
  };

  const handleSaveTokenLimit = async (keyId: string) => {
    try {
      const limit = Math.max(0, Number(customLimitInput) || 0);
      await fetch('/api/gateway/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: keyId, tokenLimit: limit })
      });
      setEditingLimitId(null);
      fetchVirtualKeys();
    } catch (err) {
      console.error('Failed to update token limit:', err);
    }
  };

  const handleResetTokens = async (keyId: string) => {
    if (!window.confirm('Reset token consumption counter for this key to 0?')) return;
    try {
      await fetch('/api/gateway/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: keyId, resetTokens: true })
      });
      fetchVirtualKeys();
    } catch (err) {
      console.error('Failed to reset tokens:', err);
    }
  };

  const handleDeleteVirtualKey = async (keyId: string) => {
    if (!window.confirm('Are you sure you want to revoke and delete this virtual key?')) return;
    try {
      await fetch(`/api/gateway/keys?id=${keyId}`, { method: 'DELETE' });
      fetchVirtualKeys();
    } catch (err) {
      console.error('Failed to delete virtual key:', err);
    }
  };

  const selectedAccentObj = ACCENT_COLORS.find((c) => c.id === accentColor) || ACCENT_COLORS[0];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6 animate-in fade-in duration-150 select-none cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-800 rounded-3xl shadow-2xl flex flex-col md:flex-row max-h-[88vh] overflow-hidden text-[#0d0d0d] dark:text-[#ececec] font-sans cursor-default"
      >
        {/* Left Sidebar Navigation (Matches ChatGPT Settings in Image 5) */}
        <div className="w-full md:w-64 bg-[#f9f9f9] dark:bg-[#1c1c1c] border-r border-[#e5e5e5] dark:border-neutral-800 p-3 flex flex-col justify-between flex-shrink-0">
          <div>
            {/* Search Settings Input */}
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search settings"
                className="w-full bg-white dark:bg-[#252525] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-500 shadow-sm"
              />
            </div>

            {/* Navigation Menu */}
            <nav className="space-y-1 text-xs">
              <button
                onClick={() => setActiveTab('GENERAL')}
                style={activeTab === 'GENERAL' ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium transition-all cursor-pointer ${
                  activeTab === 'GENERAL'
                    ? 'shadow-sm'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                }`}
              >
                <Settings className="w-4 h-4" />
                <span>General</span>
              </button>

              <button
                onClick={() => setActiveTab('SKILLS')}
                style={activeTab === 'SKILLS' ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left font-medium transition-all cursor-pointer ${
                  activeTab === 'SKILLS'
                    ? 'shadow-sm'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Skills & Tools</span>
                </div>
                <span className="text-[10px] bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200 px-1.5 py-0.2 rounded-full font-bold">
                  {skills.filter((s) => s.isEnabled).length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('VOICE')}
                style={activeTab === 'VOICE' ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium transition-all cursor-pointer ${
                  activeTab === 'VOICE'
                    ? 'shadow-sm'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                }`}
              >
                <Volume2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Voice Assistant</span>
              </button>

              <button
                onClick={() => setActiveTab('PROVIDERS')}
                style={activeTab === 'PROVIDERS' ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium transition-all cursor-pointer ${
                  activeTab === 'PROVIDERS'
                    ? 'shadow-sm'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                }`}
              >
                <Server className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>AI Brain & Providers</span>
              </button>

              <button
                onClick={() => setActiveTab('VIRTUAL_KEYS')}
                style={activeTab === 'VIRTUAL_KEYS' ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium transition-all cursor-pointer ${
                  activeTab === 'VIRTUAL_KEYS'
                    ? 'shadow-sm'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                }`}
              >
                <Key className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Virtual Keys & IDE</span>
              </button>

              <button
                onClick={() => setActiveTab('TOKENS')}
                style={activeTab === 'TOKENS' ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left font-medium transition-all cursor-pointer ${
                  activeTab === 'TOKENS'
                    ? 'shadow-sm'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BarChart2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>Tokens</span>
                </div>
                <span className="text-[10px] bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200 px-1.5 py-0.2 rounded-full font-bold">
                  {aggregateUsage.activeModels.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('DATA')}
                style={activeTab === 'DATA' ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium transition-all cursor-pointer ${
                  activeTab === 'DATA'
                    ? 'shadow-sm'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                }`}
              >
                <Database className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                <span>Data Controls</span>
              </button>

              <button
                onClick={() => setActiveTab('SECURITY')}
                style={activeTab === 'SECURITY' ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium transition-all cursor-pointer ${
                  activeTab === 'SECURITY'
                    ? 'shadow-sm'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                }`}
              >
                <Shield className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                <span>Security & Policy</span>
              </button>
            </nav>
          </div>

          <div className="pt-3 border-t border-[#e5e5e5] dark:border-neutral-800 text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 flex-wrap">
            <DedsecBrand size="xs" />
            <span>Studio v2.4 • ChatGPT Standard</span>
          </div>
        </div>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white dark:bg-[#181818]">
          {/* Top Bar with Close button */}
          <div className="px-6 py-4 border-b border-[#e5e5e5] dark:border-neutral-800 flex items-center justify-between">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
              {activeTab === 'GENERAL' && 'General'}
              {activeTab === 'SKILLS' && 'Skills & Tools'}
              {activeTab === 'VOICE' && 'Voice Assistant'}
              {activeTab === 'PROVIDERS' && 'AI Brain & Cloud Providers'}
              {activeTab === 'VIRTUAL_KEYS' && 'Virtual IDE API Gateway'}
              {activeTab === 'TOKENS' && 'Tokens & Model Analytics'}
              {activeTab === 'DATA' && 'Data & Memory Controls'}
              {activeTab === 'SECURITY' && 'Security & Process Isolation'}
            </h2>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Main Content Pane */}
          <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs">
            {/* TAB 1: GENERAL (Image 5 Reproduction) */}
            {activeTab === 'GENERAL' && (
              <div className="space-y-6 max-w-xl">
                {/* Secure your account Banner (Image 5) */}
                <div className="p-4 rounded-2xl bg-[#f9f9f9] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 flex items-start gap-3 relative shadow-sm">
                  <div className={`w-8 h-8 rounded-lg ${isMfaEnabled ? 'bg-emerald-600 text-white' : 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center gap-2">
                      <div className="font-semibold text-neutral-900 dark:text-white text-xs">Secure your account</div>
                      {isMfaEnabled && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 rounded-full flex items-center gap-1">
                          <Check className="w-2.5 h-2.5" /> Protected (MFA Active)
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5 leading-relaxed">
                      {isMfaEnabled
                        ? 'Multi-factor authentication (TOTP Authenticator & backup keys) is active and protecting your workspace login.'
                        : 'Add multi-factor authentication (MFA) to help protect your account when logging in.'}
                    </div>
                    <button
                      onClick={() => setIsMfaModalOpen(true)}
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                      className="mt-2.5 px-3 py-1.5 rounded-full text-white text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1.5 hover:opacity-90 active:scale-95 shadow-xs"
                    >
                      <Shield className="w-3 h-3" />
                      <span>{isMfaEnabled ? 'Manage MFA Settings' : 'Set up MFA'}</span>
                    </button>
                  </div>
                </div>

                {/* Auto-save notification */}
                {generalNotice && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2 animate-in fade-in">
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{generalNotice} (saved to workspace)</span>
                  </div>
                )}

                {/* Appearance */}
                <div className="flex items-center justify-between py-2 border-b border-[#f0f0f0] dark:border-neutral-800">
                  <span className="font-medium text-neutral-900 dark:text-white text-xs">Appearance</span>
                  <div className="flex items-center gap-1 bg-[#f0f0f0] dark:bg-[#252525] p-1 rounded-xl">
                    {(['system', 'light', 'dark'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => handleAppearanceChange(mode)}
                        style={appearance === mode ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                        className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer transition-all ${
                          appearance === mode
                            ? 'shadow-sm font-semibold'
                            : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Contrast */}
                <div className="flex items-center justify-between py-2 border-b border-[#f0f0f0] dark:border-neutral-800">
                  <span className="font-medium text-neutral-900 dark:text-white text-xs">Contrast</span>
                  <div className="flex items-center gap-1 bg-[#f0f0f0] dark:bg-[#252525] p-1 rounded-xl">
                    {(['default', 'high'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => handleContrastChange(mode)}
                        style={contrast === mode ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' } : undefined}
                        className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer transition-all ${
                          contrast === mode
                            ? 'shadow-sm font-semibold'
                            : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Accent color Dropdown (Image 5 with colored circle dots!) */}
                <div className="flex items-center justify-between py-2 border-b border-[#f0f0f0] dark:border-neutral-800 relative">
                  <span className="font-medium text-neutral-900 dark:text-white text-xs">Accent color</span>
                  <div className="relative">
                    <button
                      onClick={() => setIsAccentMenuOpen(!isAccentMenuOpen)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#e5e5e5] dark:border-neutral-700 bg-white dark:bg-[#252525] text-neutral-800 dark:text-neutral-200 text-xs hover:border-neutral-400 dark:hover:border-neutral-500 transition-all cursor-pointer shadow-sm"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-neutral-300 dark:border-neutral-600"
                        style={{ backgroundColor: selectedAccentObj.color }}
                      />
                      <span>{selectedAccentObj.name}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
                    </button>

                    {isAccentMenuOpen && (
                      <div className="absolute right-0 top-full mt-1.5 w-44 bg-white dark:bg-[#252525] border border-[#e5e5e5] dark:border-neutral-700 rounded-2xl shadow-xl py-1.5 z-20 animate-in fade-in duration-100">
                        {ACCENT_COLORS.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => {
                              handleAccentChange(item.id);
                              setIsAccentMenuOpen(false);
                            }}
                            className="w-full flex items-center justify-between px-3 py-2 hover:bg-[#f5f5f5] dark:hover:bg-[#333333] text-xs text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className="w-3 h-3 rounded-full border border-neutral-300 dark:border-neutral-600"
                                style={{ backgroundColor: item.color }}
                              />
                              <span>{item.name}</span>
                            </div>
                            {accentColor === item.id && <Check className="w-3.5 h-3.5 text-neutral-800 dark:text-white" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Language */}
                <div className="flex items-center justify-between py-2 border-b border-[#f0f0f0] dark:border-neutral-800">
                  <span className="font-medium text-neutral-900 dark:text-white text-xs">Language</span>
                  <select
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="bg-white dark:bg-[#252525] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl px-3 py-1.5 text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none shadow-sm cursor-pointer"
                  >
                    <option value="Auto-detect">Auto-detect</option>
                    <option value="English">English (US)</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Spanish">Spanish</option>
                    <option value="German">German</option>
                  </select>
                </div>

                {/* Higher intelligence toggle (Image 5) */}
                <div className="flex items-center justify-between py-3 border-b border-[#f0f0f0] dark:border-neutral-800">
                  <div className="pr-4">
                    <div className="font-medium text-neutral-900 dark:text-white text-xs">Higher intelligence</div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Dedsec can automatically use a higher intelligence setting when you ask a complex question.
                    </div>
                  </div>
                  <button
                    onClick={() => handleHigherIntelligenceChange(!higherIntelligence)}
                    style={higherIntelligence ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer flex-shrink-0 ${
                      higherIntelligence ? '' : 'bg-neutral-300 dark:bg-neutral-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                        higherIntelligence ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Floating Quick Action Dock Toggle */}
                <div className="flex items-center justify-between py-3 border-b border-[#f0f0f0] dark:border-neutral-800">
                  <div className="pr-4">
                    <div className="font-medium text-neutral-900 dark:text-white text-xs">Floating Quick Action Dock</div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Show or hide the floating draggable quick launcher bar at the bottom of your screen.
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const next = !floatingDockEnabled;
                      setFloatingDockEnabled(next);
                      try {
                        localStorage.setItem('dedsec_floating_dock_enabled', String(next));
                        notifyChange(`Floating quick dock ${next ? 'enabled' : 'disabled'}`);
                        window.dispatchEvent(new CustomEvent('toggle-floating-dock', { detail: next }));
                        window.dispatchEvent(new CustomEvent('dedsec_floating_dock_toggle', { detail: next }));
                      } catch {}
                    }}
                    style={floatingDockEnabled ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer flex-shrink-0 ${
                      floatingDockEnabled ? '' : 'bg-neutral-300 dark:bg-neutral-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                        floatingDockEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Global App Updates & Release Channels */}
                <div className="p-4 rounded-2xl bg-[#f9f9f9] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                      <span className="font-semibold text-neutral-900 dark:text-white text-xs">Global App Updates</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 font-semibold">
                      v1.0.1 Stable
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    DedSec automatically checks for new models, runtime patches, and tactical skill updates over-the-air.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        if (onOpenUpdates) {
                          onClose();
                          onOpenUpdates();
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-black font-semibold text-xs hover:opacity-90 transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Check for Updates</span>
                    </button>
                  </div>
                </div>

                {/* Native Desktop & Mobile Applications */}
                <div className="p-4 rounded-2xl bg-[#f9f9f9] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span className="font-semibold text-neutral-900 dark:text-white text-xs">Native Standalone Apps</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-500">Tauri v2 + Air-Gapped</span>
                  </div>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    Install personal native executables with hardware acceleration (CUDA, Metal, DirectML) and zero browser overhead.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <a
                      href="/api/download?platform=windows"
                      download
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white dark:bg-[#252525] border border-[#e5e5e5] dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:border-neutral-400 dark:hover:border-neutral-500 transition-colors"
                    >
                      <Laptop className="w-3.5 h-3.5 text-blue-500" />
                      <span>Windows (.exe)</span>
                    </a>
                    <a
                      href="/api/download?platform=mac"
                      download
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white dark:bg-[#252525] border border-[#e5e5e5] dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:border-neutral-400 dark:hover:border-neutral-500 transition-colors"
                    >
                      <Apple className="w-3.5 h-3.5 text-neutral-800 dark:text-white" />
                      <span>macOS (.dmg)</span>
                    </a>
                    <a
                      href="/api/download?platform=android"
                      download
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white dark:bg-[#252525] border border-[#e5e5e5] dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:border-neutral-400 dark:hover:border-neutral-500 transition-colors"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Android (.apk)</span>
                    </a>
                  </div>
                  {onGoToLanding && (
                    <div className="pt-2">
                      <button
                        onClick={() => {
                          onClose();
                          onGoToLanding();
                        }}
                        className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>View Vercel-Style Landing Page & System Blueprint &rarr;</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: SKILLS & TOOLS (NEW REQUESTED SECTION!) */}
            {activeTab === 'SKILLS' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#fafafa] dark:bg-[#202020] p-4 rounded-2xl border border-[#e5e5e5] dark:border-neutral-800">
                  <div>
                    <h3 className="text-xs font-semibold text-neutral-900 dark:text-white">Configured Skills & Tools</h3>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Enable or disable capabilities for code generation, cybersecurity, web research, and multimodal OCR.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={skillSearch}
                      onChange={(e) => setSkillSearch(e.target.value)}
                      placeholder="Filter skills..."
                      className="w-full bg-white dark:bg-[#252525] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-neutral-800 dark:text-neutral-200 placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none shadow-sm"
                    />
                  </div>
                </div>

                {loadingSkills ? (
                  <div className="flex items-center justify-center p-8 text-neutral-500 dark:text-neutral-400 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                    <span>Loading skills...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {skills
                      .filter(
                        (s) =>
                          !skillSearch ||
                          s.name.toLowerCase().includes(skillSearch.toLowerCase()) ||
                          s.description.toLowerCase().includes(skillSearch.toLowerCase())
                      )
                      .map((skill) => (
                        <div
                          key={skill.id}
                          className="p-4 rounded-2xl bg-white dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-sm hover:border-neutral-300 dark:hover:border-neutral-700 transition-all flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                                {skill.category}
                              </span>
                              <button
                                onClick={() => handleToggleSkill(skill.id, skill.isEnabled)}
                                className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                                  skill.isEnabled ? 'bg-black dark:bg-white' : 'bg-neutral-300 dark:bg-neutral-700'
                                }`}
                              >
                                <span
                                  className={`block w-3.5 h-3.5 rounded-full ${skill.isEnabled ? 'bg-white dark:bg-black' : 'bg-white'} shadow-sm transition-transform ${
                                    skill.isEnabled ? 'translate-x-4.5' : 'translate-x-0.5'
                                  }`}
                                />
                              </button>
                            </div>
                            <h4 className="font-semibold text-neutral-900 dark:text-white text-xs mb-1">{skill.name}</h4>
                            <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed mb-2.5">
                              {skill.description}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 text-[10px] text-neutral-500 dark:text-neutral-400 space-y-1">
                            <div>
                              <strong className="text-neutral-700 dark:text-neutral-300">What it does:</strong> {skill.whatItDoes}
                            </div>
                            <div>
                              <strong className="text-neutral-700 dark:text-neutral-300">When to use:</strong> {skill.whenToUse}
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: VOICE ASSISTANT */}
            {activeTab === 'VOICE' && (
              <div className="space-y-6 max-w-xl">
                <div className="p-4 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 space-y-1">
                  <h3 className="text-xs font-semibold text-neutral-900 dark:text-white">Voice Assistant Replies</h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Control speech synthesis, voice personality, and auto-reply audio playback.
                  </p>
                </div>

                {/* Speech Enable Toggle */}
                <div className="flex items-center justify-between py-2 border-b border-[#f0f0f0] dark:border-neutral-800">
                  <div>
                    <span className="font-medium text-neutral-900 dark:text-white text-xs">Speech Audio Output</span>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Read assistant responses aloud automatically</div>
                  </div>
                  <button
                    onClick={() => setVoiceSpeechEnabled(!voiceSpeechEnabled)}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      voiceSpeechEnabled ? 'bg-black dark:bg-white' : 'bg-neutral-300 dark:bg-neutral-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full ${voiceSpeechEnabled ? 'bg-white dark:bg-black' : 'bg-white'} shadow-sm transition-transform ${
                        voiceSpeechEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Voice Model Selection */}
                <div className="space-y-2">
                  <span className="font-medium text-neutral-900 dark:text-white text-xs">Assistant Voice Persona</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {VOICE_OPTIONS.map((voice) => (
                      <button
                        key={voice.id}
                        onClick={() => setSelectedVoice(voice.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          selectedVoice === voice.id
                            ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-sm'
                            : 'bg-white dark:bg-[#222222] border-[#e5e5e5] dark:border-neutral-700 hover:bg-[#f9f9f9] dark:hover:bg-[#282828] text-neutral-800 dark:text-neutral-200'
                        }`}
                      >
                        <div className="font-medium text-xs">{voice.name}</div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            selectedVoice === voice.id ? 'text-neutral-300 dark:text-neutral-600' : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {voice.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Speech Speed Slider */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-neutral-900 dark:text-white text-xs">Speech Speed</span>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white">{voiceSpeed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.5"
                    step="0.05"
                    value={voiceSpeed}
                    onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                    className="w-full accent-neutral-900 dark:accent-white bg-neutral-200 dark:bg-neutral-700 cursor-pointer h-1.5 rounded-lg"
                  />
                  <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
                    <span>Slower (0.75x)</span>
                    <span>Normal (1.0x)</span>
                    <span>Fast (1.5x)</span>
                  </div>
                </div>

                {/* Test Voice Sample Button */}
                <div className="pt-2">
                  <button
                    onClick={handlePlayVoiceSample}
                    disabled={isPlayingVoiceSample}
                    className="px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer shadow-sm disabled:opacity-50"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{isPlayingVoiceSample ? 'Speaking Sample...' : 'Test Voice Audio'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 4: PROVIDERS & REAL BRAIN */}
            {activeTab === 'PROVIDERS' && (
              <div className="space-y-6">
                {/* Active Brain Status Banner (Dynamic: Cloud, Auto, or Local GGUF) */}
                <div className="p-4 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 flex items-start justify-between gap-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white ${
                      isAuto ? 'bg-amber-500 shadow-amber-500/20 shadow-md' :
                      isCloud ? 'bg-blue-600 shadow-blue-600/20 shadow-md' :
                      'bg-purple-600 shadow-purple-600/20 shadow-md'
                    }`}>
                      {isAuto ? <Zap className="w-5 h-5 fill-current" /> :
                       isCloud ? <Cloud className="w-5 h-5" /> :
                       <Sparkles className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-neutral-900 dark:text-white text-xs">
                          Active Brain: {isAuto ? '⚡ Auto Model (Intelligent Routing)' : (currentActiveModel?.displayName || 'Gemma 4 E2B Uncensored')}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isAuto ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300' :
                          isCloud ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300' :
                          'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300'
                        }`}>
                          {isAuto ? 'Dynamic Autonomous Router' :
                           isCloud ? `${((currentActiveModel as any)?.provider || currentActiveModel?.providerId || 'Cloud API').toUpperCase()} Ready` :
                           'Multimodal Vision Ready'}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                        {isAuto ? (
                          <span>Dynamically evaluates task complexity, dispatches to the optimal AI model, and synchronizes cross-model context.</span>
                        ) : isCloud ? (
                          <span>Cloud Provider: <strong className="text-neutral-800 dark:text-neutral-200">{(currentActiveModel as any)?.provider || currentActiveModel?.providerId}</strong> • Context Window: <code className="text-[10px] bg-neutral-200 dark:bg-neutral-700 px-1 py-0.5 rounded text-neutral-800 dark:text-neutral-200">{Math.round((currentActiveModel?.contextLength || 32768) / 1024)}k tokens</code> • Real-time cloud inference.</span>
                        ) : (
                          <>
                            Multimodal projector loaded:{' '}
                            <code className="text-[10px] bg-neutral-200 dark:bg-neutral-700 px-1 py-0.5 rounded text-neutral-800 dark:text-neutral-200">
                              {localBrainInfo.mmprojName}
                            </code>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                    {isAuto ? 'AUTONOMOUS' : isCloud ? 'CONNECTED' : 'PAIRED & ACTIVE'}
                  </span>
                </div>

                {/* Executive Overview Stat Bar */}
                {(() => {
                  const totalProvidersCount = providers.length;
                  const activeProvidersCount = providers.filter((p) => p.isEnabled !== false).length;
                  const totalModelsAcrossProviders = providers.reduce((sum, p) => sum + (p.modelsCount || 0), 0);
                  const totalTokensConsumedAcrossProviders = providers.reduce((sum, p) => sum + (p.tokensUsed || 0), 0);

                  const filteredProviders = providers.filter((p) => {
                    if (providerFilter === 'active' && p.isEnabled === false) return false;
                    if (providerFilter === 'deactivated' && p.isEnabled !== false) return false;
                    if (providerSearch.trim()) {
                      const q = providerSearch.toLowerCase().trim();
                      const matchName = p.name.toLowerCase().includes(q);
                      const matchUrl = p.baseUrl.toLowerCase().includes(q);
                      const matchType = p.type.toLowerCase().includes(q);
                      const matchModel = (p.models || []).some((m) =>
                        (m.displayName || m.name || m.id).toLowerCase().includes(q)
                      );
                      return matchName || matchUrl || matchType || matchModel;
                    }
                    return true;
                  });

                  return (
                    <div className="space-y-4">
                      {/* Overview Metrics Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-2xs">
                          <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-[11px] font-medium">
                            <Server className="w-3.5 h-3.5 text-blue-500" />
                            <span>Total Providers</span>
                          </div>
                          <div className="mt-1 text-base font-bold text-neutral-900 dark:text-white">
                            {totalProvidersCount}
                          </div>
                          <div className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                            Cloud & local engines
                          </div>
                        </div>

                        <div className="p-3 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-2xs">
                          <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-[11px] font-medium">
                            <Activity className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Active Providers</span>
                          </div>
                          <div className="mt-1 text-base font-bold text-emerald-600 dark:text-emerald-400">
                            {activeProvidersCount} <span className="text-xs font-normal text-neutral-400">/ {totalProvidersCount}</span>
                          </div>
                          <div className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                            Online in auto-router
                          </div>
                        </div>

                        <div className="p-3 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-2xs">
                          <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-[11px] font-medium">
                            <Layers className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Dedsec Catalog</span>
                          </div>
                          <div className="mt-1 text-base font-bold text-indigo-600 dark:text-indigo-400">
                            {totalModelsAcrossProviders} <span className="text-xs font-semibold text-neutral-500">Models</span>
                          </div>
                          <div className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                            Synced to workspace
                          </div>
                        </div>

                        <div className="p-3 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-2xs">
                          <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-[11px] font-medium">
                            <Gauge className="w-3.5 h-3.5 text-amber-500" />
                            <span>Total Key Tokens</span>
                          </div>
                          <div className="mt-1 text-base font-bold text-neutral-900 dark:text-white">
                            {totalTokensConsumedAcrossProviders.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                            Consumed across keys
                          </div>
                        </div>
                      </div>

                      {/* Header Action & Search Controls */}
                      <div className="p-4 rounded-2xl bg-neutral-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
                        <div>
                          <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                            <Plus className="w-4 h-4 text-emerald-400" />
                            <span>Add Custom API Key or Provider</span>
                          </div>
                          <p className="text-[11px] text-neutral-300 mt-0.5">
                            Connect Google Gemini, Mistral, Groq, OpenRouter, OpenAI, Anthropic, or custom endpoints.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddCustom(!showAddCustom)}
                          className="px-3.5 py-1.5 rounded-xl bg-white text-neutral-900 text-xs font-bold hover:bg-neutral-100 transition-colors shrink-0 cursor-pointer shadow-sm"
                        >
                          {showAddCustom ? 'Close Form' : '+ Add Custom Key'}
                        </button>
                      </div>

                      {/* Add Custom Provider Form */}
                      {showAddCustom && (
                        <form onSubmit={handleSaveCustomProvider} className="p-4 rounded-2xl bg-neutral-50 dark:bg-[#202020] border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-3 animate-in fade-in">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <span className="text-xs font-bold text-neutral-900 dark:text-white">Configure New AI Provider</span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] text-neutral-400 font-medium">Quick Fill:</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomName('Google AI Studio (Gemini)');
                                  setCustomBaseUrl('https://generativelanguage.googleapis.com/v1beta/openai');
                                }}
                                className="px-2 py-0.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 text-[10px] text-neutral-700 dark:text-neutral-200 cursor-pointer transition-colors"
                              >
                                Google Studio
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomName('DeepSeek');
                                  setCustomBaseUrl('https://api.deepseek.com/v1');
                                }}
                                className="px-2 py-0.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 text-[10px] text-neutral-700 dark:text-neutral-200 cursor-pointer transition-colors"
                              >
                                DeepSeek
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomName('Groq Cloud');
                                  setCustomBaseUrl('https://api.groq.com/openai/v1');
                                }}
                                className="px-2 py-0.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 text-[10px] text-neutral-700 dark:text-neutral-200 cursor-pointer transition-colors"
                              >
                                Groq
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomName('OpenRouter');
                                  setCustomBaseUrl('https://openrouter.ai/api/v1');
                                }}
                                className="px-2 py-0.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 text-[10px] text-neutral-700 dark:text-neutral-200 cursor-pointer transition-colors"
                              >
                                OpenRouter
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomName('Mistral AI');
                                  setCustomBaseUrl('https://api.mistral.ai/v1');
                                }}
                                className="px-2 py-0.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 text-[10px] text-neutral-700 dark:text-neutral-200 cursor-pointer transition-colors"
                              >
                                Mistral
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300 block mb-1">Provider Name</label>
                              <input
                                type="text"
                                value={customName}
                                onChange={(e) => setCustomName(e.target.value)}
                                placeholder="e.g. OpenRouter, DeepSeek, Anthropic"
                                className="w-full bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 rounded-xl px-3 py-1.5 text-xs text-neutral-900 dark:text-white focus:outline-none"
                                required
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300 block mb-1">API Base URL</label>
                              <input
                                type="text"
                                value={customBaseUrl}
                                onChange={(e) => setCustomBaseUrl(e.target.value)}
                                placeholder="https://api.openai.com/v1"
                                className="w-full bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 rounded-xl px-3 py-1.5 text-xs text-neutral-900 dark:text-white focus:outline-none font-mono"
                                required
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300 block mb-1">API Key / Token (Bearer)</label>
                            <input
                              type="password"
                              value={customApiKey}
                              onChange={(e) => setCustomApiKey(e.target.value)}
                              placeholder="sk-..."
                              className="w-full bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 rounded-xl px-3 py-1.5 text-xs text-neutral-900 dark:text-white focus:outline-none font-mono"
                              required
                            />
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setShowAddCustom(false)}
                              className="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 rounded-xl bg-black dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-black text-xs font-semibold cursor-pointer shadow-sm"
                            >
                              Save Provider & Key
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Search and Filter Toolbar */}
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-2 bg-[#f4f4f4] dark:bg-[#1e1e1e] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl">
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                          <input
                            type="text"
                            value={providerSearch}
                            onChange={(e) => setProviderSearch(e.target.value)}
                            placeholder="Filter providers by name, URL, or model..."
                            className="w-full bg-white dark:bg-[#151515] border border-neutral-200 dark:border-neutral-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {(['all', 'active', 'deactivated'] as const).map((filterMode) => (
                            <button
                              key={filterMode}
                              type="button"
                              onClick={() => setProviderFilter(filterMode)}
                              className={`px-3 py-1 rounded-xl text-xs font-medium capitalize cursor-pointer transition-all ${
                                providerFilter === filterMode
                                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-2xs font-semibold'
                                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                              }`}
                            >
                              {filterMode === 'all' && `All (${totalProvidersCount})`}
                              {filterMode === 'active' && `Active (${activeProvidersCount})`}
                              {filterMode === 'deactivated' && `Deactivated (${totalProvidersCount - activeProvidersCount})`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Providers Cards List */}
                      {loadingProviders ? (
                        <div className="flex items-center justify-center p-8 text-neutral-500 gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                          <span>Loading providers and models catalog...</span>
                        </div>
                      ) : filteredProviders.length === 0 ? (
                        <div className="p-8 text-center rounded-2xl bg-neutral-50 dark:bg-[#202020] border border-neutral-200 dark:border-neutral-800 text-neutral-500">
                          <Server className="w-8 h-8 mx-auto text-neutral-400 mb-2 opacity-60" />
                          <div className="font-semibold text-xs text-neutral-700 dark:text-neutral-300">No matching providers found</div>
                          <div className="text-[11px] text-neutral-400 mt-0.5">Try clearing your search or filter options.</div>
                        </div>
                      ) : (
                        filteredProviders.map((p) => {
                          const isDeactivated = p.isEnabled === false;
                          const isToggling = togglingProviderId === p.id;
                          const isExpanded = Boolean(expandedProviderModels[p.id]);
                          const modelFilter = (providerModelSearch[p.id] || '').toLowerCase().trim();
                          const displayModels = (p.models || []).filter((m) =>
                            !modelFilter ||
                            (m.displayName || m.name || m.id).toLowerCase().includes(modelFilter)
                          );

                          return (
                            <div
                              key={p.id}
                              className={`p-4 rounded-2xl border transition-all space-y-3 shadow-xs ${
                                isDeactivated
                                  ? 'bg-[#fafafa] dark:bg-[#191919] border-amber-200/60 dark:border-amber-900/40 opacity-90'
                                  : 'bg-white dark:bg-[#202020] border-[#e5e5e5] dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                              }`}
                            >
                              {editingProviderId === p.id ? (
                                /* Inline Edit Provider Form */
                                <form onSubmit={handleSaveProviderEdits} className="space-y-3 p-1 animate-in fade-in">
                                  <div className="flex items-center justify-between pb-1 border-b border-neutral-100 dark:border-neutral-800">
                                    <span className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                                      <Edit2 className="w-3.5 h-3.5 text-blue-600" />
                                      <span>Edit Provider: {p.name}</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setEditingProviderId(null)}
                                      className="text-xs text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <div>
                                      <label className="text-[10px] font-semibold text-neutral-600 dark:text-neutral-400 block mb-0.5">Provider Name</label>
                                      <input
                                        type="text"
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        className="w-full bg-[#f9f9f9] dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl px-2.5 py-1.5 text-xs text-neutral-900 dark:text-white focus:outline-none"
                                        required
                                      />
                                    </div>
                                    <div>
                                      <label className="text-[10px] font-semibold text-neutral-600 dark:text-neutral-400 block mb-0.5">Provider Type</label>
                                      <select
                                        value={editType}
                                        onChange={(e) => setEditType(e.target.value)}
                                        className="w-full bg-[#f9f9f9] dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl px-2.5 py-1.5 text-xs text-neutral-900 dark:text-white focus:outline-none"
                                      >
                                        <option value="openai-compatible">OpenAI Compatible / Cloud</option>
                                        <option value="ollama">Ollama</option>
                                        <option value="llamacpp">llama.cpp / llamafile</option>
                                        <option value="openrouter">OpenRouter</option>
                                        <option value="groq">Groq</option>
                                      </select>
                                    </div>
                                  </div>

                                  <div>
                                    <label className="text-[10px] font-semibold text-neutral-600 dark:text-neutral-400 block mb-0.5">API Base URL</label>
                                    <input
                                      type="text"
                                      value={editBaseUrl}
                                      onChange={(e) => setEditBaseUrl(e.target.value)}
                                      className="w-full bg-[#f9f9f9] dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl px-2.5 py-1.5 text-xs text-neutral-900 dark:text-white focus:outline-none font-mono"
                                      required
                                    />
                                  </div>

                                  <div>
                                    <label className="text-[10px] font-semibold text-neutral-600 dark:text-neutral-400 block mb-0.5">New API Key (leave blank to keep current)</label>
                                    <input
                                      type="password"
                                      value={editApiKey}
                                      onChange={(e) => setEditApiKey(e.target.value)}
                                      placeholder="sk-... (optional)"
                                      className="w-full bg-[#f9f9f9] dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl px-2.5 py-1.5 text-xs text-neutral-900 dark:text-white focus:outline-none font-mono"
                                    />
                                  </div>

                                  <div className="flex justify-end gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingProviderId(null)}
                                      className="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="submit"
                                      className="px-4 py-1.5 rounded-xl bg-black dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-black text-xs font-semibold cursor-pointer shadow-sm"
                                    >
                                      Save Changes
                                    </button>
                                  </div>
                                </form>
                              ) : (
                                /* Upgraded Provider Card Content */
                                <>
                                  {/* Top Row: Provider identity, Activation Toggle & Actions */}
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                                        isDeactivated
                                          ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-400'
                                          : 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                                      }`}>
                                        {p.isLocal ? <HardDrive className="w-3.5 h-3.5" /> : <Cloud className="w-3.5 h-3.5" />}
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="font-semibold text-neutral-900 dark:text-white text-xs truncate">
                                            {p.name}
                                          </span>
                                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700">
                                            {p.type}
                                          </span>
                                        </div>
                                        <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-mono truncate block">
                                          {p.baseUrl}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Right Controls: Activation Switch, Status Pill, Edit & Delete */}
                                    <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                                      {/* Activation / Deactivation Toggle Switch */}
                                      <div className="flex items-center gap-1.5 bg-[#f5f5f5] dark:bg-[#282828] px-2 py-1 rounded-xl border border-neutral-200 dark:border-neutral-700">
                                        <button
                                          type="button"
                                          onClick={() => handleToggleProviderActive(p.id, p.isEnabled !== false)}
                                          disabled={isToggling}
                                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                            !isDeactivated ? 'bg-emerald-600' : 'bg-neutral-300 dark:bg-neutral-600'
                                          }`}
                                          title={!isDeactivated ? 'Click to Deactivate (Stops models, preserves API key)' : 'Click to Activate (Restores models into workspace)'}
                                        >
                                          <span
                                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                                              !isDeactivated ? 'translate-x-4' : 'translate-x-0'
                                            }`}
                                          />
                                        </button>
                                        <span
                                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                                            !isDeactivated
                                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                                          }`}
                                        >
                                          {!isDeactivated ? 'ONLINE' : 'DEACTIVATED'}
                                        </span>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => startEditProvider(p)}
                                        className="p-1.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                                        title="Edit Provider Settings"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>

                                      {!['prov-ollama', 'prov-llamacpp'].includes(p.id) && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteProvider(p.id)}
                                          className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                          title="Remove Provider"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {/* Deactivated Notice Banner */}
                                  {isDeactivated && (
                                    <div className="px-3 py-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 text-[11px] flex items-center justify-between gap-2 animate-in fade-in">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <Pause className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                        <span className="truncate">
                                          Models stopped & hidden from workspace catalog. Key is saved and ready to resume anytime.
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleProviderActive(p.id, false)}
                                        className="text-[10px] font-bold underline hover:no-underline cursor-pointer text-amber-800 dark:text-amber-300 shrink-0"
                                      >
                                        Activate
                                      </button>
                                    </div>
                                  )}

                                  {/* Metrics Row: Models Given to Dedsec & Token Usage */}
                                  <div className="flex flex-wrap items-center justify-between gap-2 py-1 px-2.5 rounded-xl bg-[#f8f8f8] dark:bg-[#181818] border border-neutral-100 dark:border-neutral-800/80">
                                    {/* Models Contributed Badge */}
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <div className="flex items-center gap-1 text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
                                        <Layers className="w-3.5 h-3.5 text-indigo-500" />
                                        <span>Total Models:</span>
                                        <span className="px-1.5 py-0.2 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-bold">
                                          {p.modelsCount || 0} Models
                                        </span>
                                      </div>

                                      {(p.modelsCount || 0) > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => toggleModelExpansion(p.id)}
                                          className="px-2 py-0.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                        >
                                          <span>{isExpanded ? 'Hide Models' : `Inspect ${p.modelsCount} Models`}</span>
                                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                        </button>
                                      )}
                                    </div>

                                    {/* Tokens Consumed From This Provider Key */}
                                    <div
                                      className="flex items-center gap-1.5 text-[11px] text-neutral-700 dark:text-neutral-300"
                                      title={`Input: ${(p.promptTokensUsed || 0).toLocaleString()} • Output: ${(p.completionTokensUsed || 0).toLocaleString()} • Total: ${(p.tokensUsed || 0).toLocaleString()}`}
                                    >
                                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                                      <span>Key Usage:</span>
                                      <strong className="text-neutral-900 dark:text-white font-mono">
                                        {(p.tokensUsed || 0).toLocaleString()} Tokens
                                      </strong>
                                      <span className="text-[10px] text-neutral-400 dark:text-neutral-500 hidden md:inline font-mono">
                                        ({(p.promptTokensUsed || 0).toLocaleString()} in / {(p.completionTokensUsed || 0).toLocaleString()} out)
                                      </span>
                                    </div>
                                  </div>

                                  {/* API Key Input and Action Buttons */}
                                  <div className="flex items-center gap-2">
                                    <div className="relative flex-1">
                                      <input
                                        type={showKey[p.id] ? 'text' : 'password'}
                                        value={editingKey[p.id] !== undefined ? editingKey[p.id] : p.apiKeyMasked || ''}
                                        onChange={(e) => setEditingKey({ ...editingKey, [p.id]: e.target.value })}
                                        placeholder="Enter API key (sk-...)"
                                        className="w-full bg-[#f9f9f9] dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl px-3 py-1.5 text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 font-mono"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => setShowKey({ ...showKey, [p.id]: !showKey[p.id] })}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 cursor-pointer"
                                      >
                                        {showKey[p.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                      </button>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => handleSaveApiKey(p.id)}
                                      className="px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 text-xs font-medium transition-colors cursor-pointer shadow-sm"
                                    >
                                      {saveSuccess === p.id ? 'Saved!' : 'Save'}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleTestProvider(p)}
                                      disabled={testStatus[p.id]?.testing}
                                      className="px-3 py-1.5 rounded-xl border border-[#e5e5e5] dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer"
                                    >
                                      {testStatus[p.id]?.testing ? 'Testing...' : 'Test'}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleSyncProvider(p)}
                                      disabled={syncStatus[p.id]?.syncing}
                                      className="px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-xs font-semibold text-blue-800 dark:text-blue-300 transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                                      title="Sync available models from this API key into workspace"
                                    >
                                      <RefreshCw className={`w-3 h-3 ${syncStatus[p.id]?.syncing ? 'animate-spin text-blue-600' : ''}`} />
                                      <span>{syncStatus[p.id]?.syncing ? 'Syncing...' : 'Sync Models'}</span>
                                    </button>

                                    {/* Wake / Health Check Button & Studio Link — for Lightning AI provider */}
                                    {p.id === 'prov-lightning' && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => handleWakeProvider(p)}
                                          disabled={wakeStatus[p.id]?.waking}
                                          className="px-3 py-1.5 rounded-xl border border-purple-300 dark:border-purple-800 bg-gradient-to-r from-purple-50 to-cyan-50 dark:from-purple-950/40 dark:to-cyan-950/40 hover:from-purple-100 hover:to-cyan-100 dark:hover:from-purple-900/60 dark:hover:to-cyan-900/60 text-xs font-semibold text-purple-800 dark:text-purple-300 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                                          title="Check DedSec Studio health and wake status"
                                        >
                                          <Zap className={`w-3 h-3 ${wakeStatus[p.id]?.waking ? 'animate-pulse text-purple-600' : ''}`} />
                                          <span>{wakeStatus[p.id]?.waking ? 'Checking...' : '⚡ Wake Studio'}</span>
                                        </button>

                                        <a
                                          href="https://lightning.ai/rishi143y/default-project/studios/dedsec-ai/code"
                                          target="_blank"
                                          rel="noreferrer"
                                          className="px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 transition-colors flex items-center gap-1"
                                          title="Open DedSec Ai studio in Lightning AI"
                                        >
                                          <ExternalLink className="w-3 h-3 text-purple-500" />
                                          <span>Open Studio</span>
                                        </a>
                                      </>
                                    )}
                                  </div>

                                  {/* Prominent Live Connection Test Result */}
                                  {testStatus[p.id]?.result && (
                                    <div
                                      className={`text-[11px] font-medium pt-0.5 flex items-center gap-1.5 animate-in fade-in ${
                                        testStatus[p.id]?.success ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                      }`}
                                    >
                                      <span>{testStatus[p.id]?.success ? '✓' : '⚠️'}</span>
                                      <span>{testStatus[p.id]?.result}</span>
                                    </div>
                                  )}

                                  {/* Prominent Live Model Sync Result */}
                                  {syncStatus[p.id]?.result && (
                                    <div
                                      className={`text-[11px] font-medium pt-0.5 flex items-center gap-1.5 animate-in fade-in ${
                                        syncStatus[p.id]?.success ? 'text-blue-700 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'
                                      }`}
                                    >
                                      <span>{syncStatus[p.id]?.success ? '✓' : '⚠️'}</span>
                                      <span>{syncStatus[p.id]?.result}</span>
                                    </div>
                                  )}

                                  {/* Lightning AI Wake / Health Result */}
                                  {wakeStatus[p.id]?.result && (
                                    <div
                                      className={`text-[11px] font-medium pt-0.5 flex items-center gap-1.5 animate-in fade-in ${
                                        wakeStatus[p.id]?.success ? 'text-purple-700 dark:text-purple-400' : 'text-rose-600 dark:text-rose-400'
                                      }`}
                                    >
                                      <span>{wakeStatus[p.id]?.success ? '⚡' : '⚠️'}</span>
                                      <span>{wakeStatus[p.id]?.result}</span>
                                      {wakeStatus[p.id]?.latencyMs && (
                                        <span className="text-neutral-400 dark:text-neutral-500 font-mono">({wakeStatus[p.id]?.latencyMs}ms)</span>
                                      )}
                                    </div>
                                  )}

                                  {/* Expandable Models Drawer */}
                                  {isExpanded && (
                                    <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 space-y-2.5 animate-in fade-in">
                                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                                          <Layers className="w-3.5 h-3.5 text-indigo-500" />
                                          <span>Models Contributed by {p.name} ({displayModels.length} of {p.modelsCount || 0})</span>
                                        </div>

                                        {(p.modelsCount || 0) > 6 && (
                                          <div className="relative w-full sm:w-56">
                                            <Search className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                                            <input
                                              type="text"
                                              value={providerModelSearch[p.id] || ''}
                                              onChange={(e) =>
                                                setProviderModelSearch((prev) => ({
                                                  ...prev,
                                                  [p.id]: e.target.value
                                                }))
                                              }
                                              placeholder="Search these models..."
                                              className="w-full bg-white dark:bg-[#202020] border border-neutral-200 dark:border-neutral-700 rounded-lg pl-7 pr-2 py-1 text-[11px] text-neutral-900 dark:text-white focus:outline-none"
                                            />
                                          </div>
                                        )}
                                      </div>

                                      {displayModels.length === 0 ? (
                                        <div className="text-center py-4 text-[11px] text-neutral-400">
                                          No models found matching your search.
                                        </div>
                                      ) : (
                                        <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                            {displayModels.map((m) => (
                                              <div
                                                key={m.id}
                                                className="p-2 rounded-lg bg-white dark:bg-[#222222] border border-neutral-200 dark:border-neutral-700/80 flex flex-col justify-between gap-1 shadow-2xs"
                                              >
                                                <div className="flex items-start justify-between gap-1">
                                                  <span className="font-semibold text-neutral-900 dark:text-white text-[11px] truncate" title={m.displayName || m.name}>
                                                    {m.displayName || m.name}
                                                  </span>
                                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 shrink-0">
                                                    Ready
                                                  </span>
                                                </div>

                                                <div className="font-mono text-[10px] text-neutral-400 dark:text-neutral-500 truncate" title={m.id}>
                                                  {m.id}
                                                </div>

                                                <div className="flex items-center gap-1 pt-0.5 flex-wrap">
                                                  {m.contextLength && (
                                                    <span className="px-1.5 py-0.2 rounded text-[9px] bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 font-mono">
                                                      {Math.round(m.contextLength / 1024)}k ctx
                                                    </span>
                                                  )}
                                                  {m.parameters && m.parameters !== 'Unknown' && (
                                                    <span className="px-1.5 py-0.2 rounded text-[9px] bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                                                      {m.parameters}
                                                    </span>
                                                  )}
                                                  {m.isCode && (
                                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                                                      Code
                                                    </span>
                                                  )}
                                                  {m.isReasoning && (
                                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                                                      Reasoning
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB 5: VIRTUAL KEYS & TOKEN MANAGER */}
            {activeTab === 'VIRTUAL_KEYS' && (
              <div className="space-y-6">
                {/* Crosslink to enter external OpenAI/Claude/DeepSeek API keys */}
                <div className="p-3.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-blue-950 dark:text-blue-200 shadow-sm">
                  <div className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>Looking to configure your OpenAI, Claude, DeepSeek, or Groq API keys?</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('PROVIDERS')}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shrink-0 cursor-pointer shadow-sm transition-colors"
                  >
                    Go to AI Providers →
                  </button>
                </div>

                {/* Gateway Overview & Telemetry Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
                      <span className="text-[10px] font-medium uppercase tracking-wider">Gateway Tokens</span>
                      <Gauge className="w-3.5 h-3.5 text-indigo-500" />
                    </div>
                    <div className="text-base font-bold text-neutral-900 dark:text-white">
                      {aggregateUsage.totalTokens.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                      In: {aggregateUsage.promptTokens.toLocaleString()} • Out: {aggregateUsage.completionTokens.toLocaleString()}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
                      <span className="text-[10px] font-medium uppercase tracking-wider">Virtual Keys</span>
                      <Key className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <div className="text-base font-bold text-neutral-900 dark:text-white">
                      {virtualKeys.filter((k) => k.isActive).length} <span className="text-xs font-normal text-neutral-400">/ {virtualKeys.length}</span>
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate mt-0.5">
                      {virtualKeys.filter((k) => k.isActive).length} Active Keys
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
                      <span className="text-[10px] font-medium uppercase tracking-wider">Requests Handled</span>
                      <Activity className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="text-base font-bold text-neutral-900 dark:text-white">
                      {aggregateUsage.requestCount.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                      Via Cursor / IDEs
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
                      <span className="text-[10px] font-medium uppercase tracking-wider">Models Active</span>
                      <Layers className="w-3.5 h-3.5 text-purple-500" />
                    </div>
                    <div className="text-base font-bold text-neutral-900 dark:text-white">
                      {aggregateUsage.activeModels.length}
                    </div>
                    <div className="text-[10px] text-purple-600 dark:text-purple-400 truncate mt-0.5">
                      Tokens Consumed
                    </div>
                  </div>
                </div>

                {/* Create New Virtual Key with Token Limitations */}
                <div className="p-4 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 space-y-3 shadow-sm">
                  <div>
                    <h3 className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-emerald-500" />
                      <span>Create Virtual Gateway Key & Set Token Limits</span>
                    </h3>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Generate an OpenAI-compatible API key for Cursor, VS Code, Antigravity, or Claude Code with custom token limits.
                    </p>
                  </div>

                  <form onSubmit={handleCreateVirtualKey} className="space-y-3.5">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newKeyName}
                        onChange={(e) => setNewKeyName(e.target.value)}
                        placeholder="Key label (e.g. Cursor IDE Workstation, Kali Pentest Key)"
                        className="flex-1 bg-white dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl px-3 py-2 text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 shadow-sm"
                        required
                      />

                      <button
                        type="submit"
                        disabled={isGeneratingKey || !newKeyName.trim()}
                        className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 rounded-xl text-xs font-semibold cursor-pointer shadow-sm disabled:opacity-50 flex items-center justify-center gap-1.5 transition-colors shrink-0"
                      >
                        {isGeneratingKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                        <span>Generate Key</span>
                      </button>
                    </div>

                    {/* Key Requirement / Purpose Selector */}
                    <div>
                      <span className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 block mb-1.5 flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-indigo-500" />
                        Key Requirement & Role Specialization:
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {[
                          { id: 'coding', label: 'Powerful Coding', icon: '💻', desc: 'Auto-locks to best coder' },
                          { id: 'security', label: 'Ethical Hacking', icon: '🛡️', desc: 'Pentest lab & exploit logic' },
                          { id: 'reasoning', label: 'Deep Reasoning', icon: '🧠', desc: 'Chain-of-thought logic' },
                          { id: 'fast_copilot', label: 'Fast Copilot', icon: '⚡', desc: 'Sub-second ghost-text' },
                          { id: 'general', label: 'Universal Omni', icon: '🌐', desc: 'Multi-purpose router' },
                        ].map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setNewKeyPurpose(p.id as any);
                              fetchDetectionPreview(p.id);
                            }}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              newKeyPurpose === p.id
                                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-transparent shadow-xs'
                                : 'bg-white dark:bg-[#181818] border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-bold text-xs">
                              <span>{p.icon}</span>
                              <span>{p.label}</span>
                            </div>
                            <div className={`text-[10px] mt-0.5 line-clamp-1 ${newKeyPurpose === p.id ? 'opacity-80' : 'text-neutral-400'}`}>
                              {p.desc}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Smart Detector Live Preview Banner */}
                    <div className="p-3 bg-gradient-to-r from-indigo-50/70 to-blue-50/70 dark:from-indigo-950/30 dark:to-blue-950/30 border border-indigo-200/80 dark:border-indigo-800/60 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <div>
                          <div className="font-semibold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                            <span>Smart Model Detector:</span>
                            {loadingDetection ? (
                              <span className="text-neutral-400 font-normal">Analyzing active models...</span>
                            ) : (
                              <span className="font-mono text-indigo-700 dark:text-indigo-300 font-bold">
                                {detectedPreview?.modelName || 'Detecting...'}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                            {detectedPreview?.reason || 'Calculated via multi-criteria scoring algorithm across active models'}
                          </div>
                        </div>
                      </div>
                      {detectedPreview && (
                        <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            Quality: {detectedPreview.score}/100
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/80 dark:bg-black/40 border border-indigo-200/50 text-neutral-600 dark:text-neutral-300">
                            {detectedPreview.providerName}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Token Limitation Preset Selector */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400 flex items-center gap-1">
                        <Gauge className="w-3 h-3 text-neutral-400" />
                        Token Limit:
                      </span>
                      {[
                        { label: 'Unlimited', val: 0 },
                        { label: '100k tokens', val: 100000 },
                        { label: '500k tokens', val: 500000 },
                        { label: '1M tokens', val: 1000000 },
                        { label: '5M tokens', val: 5000000 }
                      ].map((preset) => (
                        <button
                          key={preset.val}
                          type="button"
                          onClick={() => setNewKeyTokenLimit(preset.val)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                            newKeyTokenLimit === preset.val
                              ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-xs'
                              : 'bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </form>
                </div>

                {/* Newly Created Key Alert with One-Click Copy */}
                {createdSecret && (
                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-2 shadow-sm animate-in fade-in">
                    <div className="font-semibold flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>New Virtual Key Created! Copy secret now (won&apos;t be shown again):</span>
                      </div>
                      <span className="text-[10px] bg-emerald-200/60 dark:bg-emerald-800/60 px-2 py-0.5 rounded-full font-bold">
                        OPENAI COMPATIBLE
                      </span>
                    </div>

                    <div className="flex items-center gap-2 bg-white dark:bg-[#181818] p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 font-mono text-xs">
                      <span className="flex-1 truncate select-all text-neutral-900 dark:text-white font-semibold">
                        {createdSecret}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(createdSecret);
                          setCopiedKey(true);
                          setTimeout(() => setCopiedKey(false), 2000);
                        }}
                        className="p-1.5 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/50 rounded-lg cursor-pointer transition-colors"
                        title="Copy Secret"
                      >
                        {copiedKey ? <CheckCheck className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>

                    <div className="text-[11px] text-emerald-800 dark:text-emerald-300/90 leading-relaxed">
                      💡 <strong>Quick Setup in Cursor / VS Code:</strong> Set OpenAI Base URL to <code className="px-1 py-0.5 bg-white/70 dark:bg-black/40 rounded font-mono text-[10px]">http://localhost:3000/v1</code> and paste this key.
                    </div>
                  </div>
                )}

                {/* Active Virtual Keys List with Token Usage & Limit Controls */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-neutral-900 dark:text-white text-xs flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-neutral-500" />
                      <span>Configured Virtual Keys ({virtualKeys.length})</span>
                    </h4>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Auto-monitored & rate-limited
                    </span>
                  </div>

                  {virtualKeys.length === 0 ? (
                    <div className="p-6 text-center rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-dashed border-[#e5e5e5] dark:border-neutral-800 text-neutral-500 text-xs">
                      No virtual keys generated yet. Use the form above to create your first IDE key.
                    </div>
                  ) : (
                    virtualKeys.map((vk) => {
                      const isLimitActive = vk.tokenLimit > 0;
                      const usagePercent = isLimitActive
                        ? Math.min(100, (vk.totalTokensUsed / vk.tokenLimit) * 100)
                        : 0;
                      const isLimitReached = isLimitActive && vk.totalTokensUsed >= vk.tokenLimit;
                      const isLimitNear = isLimitActive && usagePercent >= 75 && !isLimitReached;
                      const modelsUsed = (Object.values(vk.modelUsage || {}) as ModelTokenUsage[]).filter((m) => m.totalTokens > 0);
                      const isExpanded = expandedKeyUsage[vk.id];

                      return (
                        <div
                          key={vk.id}
                          className={`p-4 rounded-2xl bg-white dark:bg-[#202020] border transition-all shadow-sm space-y-3 ${
                            isLimitReached
                              ? 'border-rose-300 dark:border-rose-900 bg-rose-50/20'
                              : 'border-[#e5e5e5] dark:border-neutral-800'
                          }`}
                        >
                          {/* Header Row: Label, ID, Masked Secret, Status & Actions */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-neutral-900 dark:text-white text-xs">
                                  {vk.name}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    vk.isActive
                                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
                                  }`}
                                >
                                  {vk.isActive ? 'ACTIVE' : 'PAUSED'}
                                </span>

                                {/* Key Purpose Pill */}
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center gap-1">
                                  {vk.purpose === 'coding' && '💻 Coding'}
                                  {vk.purpose === 'security' && '🛡️ Ethical Hacking'}
                                  {vk.purpose === 'reasoning' && '🧠 Reasoning'}
                                  {vk.purpose === 'fast_copilot' && '⚡ Copilot'}
                                  {(!vk.purpose || vk.purpose === 'general') && '🌐 Omni'}
                                </span>

                                {/* Locked / Assigned Model Pill */}
                                {vk.assignedModelName && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200/80 dark:border-neutral-700 truncate max-w-[220px]" title={vk.assignedModelName}>
                                    🔒 {vk.assignedModelName}
                                  </span>
                                )}

                                {isLimitReached && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 animate-pulse">
                                    LIMIT REACHED
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-500 dark:text-neutral-400 font-mono mt-1">
                                <div className="flex items-center gap-1">
                                  <span>ID:</span>
                                  <code className="bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded text-[10px] text-neutral-800 dark:text-neutral-200">
                                    {vk.id}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(vk.id);
                                      setCopiedKeyId(vk.id);
                                      setTimeout(() => setCopiedKeyId(null), 2000);
                                    }}
                                    className="p-0.5 hover:text-neutral-800 dark:hover:text-white cursor-pointer"
                                    title="Copy Key ID"
                                  >
                                    {copiedKeyId === vk.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                  </button>
                                </div>

                                <div className="flex items-center gap-1">
                                  <span>Prefix:</span>
                                  <code className="bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded text-[10px] text-neutral-800 dark:text-neutral-200">
                                    {vk.keyPrefix}
                                  </code>
                                </div>
                              </div>
                            </div>

                            {/* Key Action Buttons */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleKeyActive(vk)}
                                className={`px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                                  vk.isActive
                                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 hover:bg-amber-100'
                                    : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100'
                                }`}
                                title={vk.isActive ? 'Pause Key' : 'Activate Key'}
                              >
                                {vk.isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                <span>{vk.isActive ? 'Pause' : 'Resume'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingLimitId(editingLimitId === vk.id ? null : vk.id);
                                  setCustomLimitInput(String(vk.tokenLimit || 500000));
                                }}
                                className="px-2.5 py-1 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer flex items-center gap-1"
                                title="Edit Token Limit"
                              >
                                <Sliders className="w-3 h-3" />
                                <span>Limit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleResetTokens(vk.id)}
                                className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                                title="Reset Token Usage to 0"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteVirtualKey(vk.id)}
                                className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                title="Revoke & Delete Key"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Token Limitation & Usage Progress Bar */}
                          <div className="space-y-1.5 pt-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1">
                                <Gauge className="w-3.5 h-3.5 text-neutral-400" />
                                <span>Tokens Consumed:</span>
                                <strong className="text-neutral-900 dark:text-white">
                                  {vk.totalTokensUsed.toLocaleString()}
                                </strong>
                              </span>

                              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                                {isLimitActive ? (
                                  <span>
                                    Limit: <strong>{vk.tokenLimit.toLocaleString()}</strong> ({usagePercent.toFixed(1)}%)
                                  </span>
                                ) : (
                                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                    No Limit (Unlimited Tokens)
                                  </span>
                                )}
                              </span>
                            </div>

                            {/* Visual Progress Bar */}
                            <div className="w-full h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                              {isLimitActive ? (
                                <div
                                  className={`h-full transition-all duration-300 rounded-full ${
                                    isLimitReached
                                      ? 'bg-rose-500'
                                      : isLimitNear
                                      ? 'bg-amber-500'
                                      : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${usagePercent}%` }}
                                />
                              ) : (
                                <div className="h-full bg-indigo-500/60 w-full" />
                              )}
                            </div>

                            {/* Token Detail Badges */}
                            <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] text-neutral-500 dark:text-neutral-400">
                              <span className="px-2 py-0.5 bg-neutral-100 dark:bg-neutral-800 rounded-md">
                                Prompt: <strong className="text-neutral-800 dark:text-neutral-200">{vk.promptTokensUsed.toLocaleString()}</strong>
                              </span>
                              <span className="px-2 py-0.5 bg-neutral-100 dark:bg-neutral-800 rounded-md">
                                Completion: <strong className="text-neutral-800 dark:text-neutral-200">{vk.completionTokensUsed.toLocaleString()}</strong>
                              </span>
                              <span className="px-2 py-0.5 bg-neutral-100 dark:bg-neutral-800 rounded-md">
                                Requests: <strong className="text-neutral-800 dark:text-neutral-200">{vk.requestCount || 0}</strong>
                              </span>
                              {vk.lastUsedAt && (
                                <span className="text-neutral-400 dark:text-neutral-500">
                                  Last active: {new Date(vk.lastUsedAt).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Inline Token Limit Editor */}
                          {editingLimitId === vk.id && (
                            <div className="p-3 rounded-xl bg-neutral-50 dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 space-y-2 animate-in fade-in">
                              <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center justify-between">
                                <span>Adjust Token Limit for {vk.name}</span>
                                <span className="text-[10px] text-neutral-500">Enter 0 for Unlimited</span>
                              </div>

                              <div className="flex gap-2">
                                <input
                                  type="number"
                                  value={customLimitInput}
                                  onChange={(e) => setCustomLimitInput(e.target.value)}
                                  placeholder="e.g. 500000 or 0 for unlimited"
                                  className="flex-1 bg-white dark:bg-[#202020] border border-neutral-300 dark:border-neutral-600 rounded-lg px-2.5 py-1 text-xs text-neutral-900 dark:text-white"
                                  min="0"
                                  step="50000"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveTokenLimit(vk.id)}
                                  className="px-3 py-1 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 rounded-lg text-xs font-semibold cursor-pointer"
                                >
                                  Save Limit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingLimitId(null)}
                                  className="px-2.5 py-1 border border-neutral-300 dark:border-neutral-600 rounded-lg text-xs text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>

                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {[
                                  { label: 'Unlimited', val: 0 },
                                  { label: '100k', val: 100000 },
                                  { label: '250k', val: 250000 },
                                  { label: '500k', val: 500000 },
                                  { label: '1M', val: 1000000 },
                                  { label: '5M', val: 5000000 }
                                ].map((p) => (
                                  <button
                                    key={p.val}
                                    type="button"
                                    onClick={() => setCustomLimitInput(String(p.val))}
                                    className="px-2 py-0.5 rounded text-[10px] bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 cursor-pointer"
                                  >
                                    {p.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Per-Key Model Usage Breakdown (Only if models were used) */}
                          <div className="pt-1 border-t border-neutral-100 dark:border-neutral-800/80">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedKeyUsage({
                                  ...expandedKeyUsage,
                                  [vk.id]: !isExpanded
                                })
                              }
                              className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                            >
                              <span>
                                Models Used by this Key ({modelsUsed.length})
                              </span>
                              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>

                            {isExpanded && (
                              <div className="mt-2 space-y-1.5 animate-in fade-in">
                                {modelsUsed.length === 0 ? (
                                  <p className="text-[10px] text-neutral-400 italic">
                                    No requests have been sent with this key yet.
                                  </p>
                                ) : (
                                  modelsUsed.map((m) => (
                                    <div
                                      key={m.modelId}
                                      className="flex items-center justify-between p-2 rounded-xl bg-neutral-50 dark:bg-[#181818] text-[11px]"
                                    >
                                      <div className="flex items-center gap-1.5 font-mono">
                                        <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                                          {m.modelId}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2 text-[10px] text-neutral-500">
                                        <span>Total: <strong className="text-neutral-800 dark:text-neutral-200">{m.totalTokens.toLocaleString()} tokens</strong></span>
                                        <span>(In: {m.promptTokens.toLocaleString()} / Out: {m.completionTokens.toLocaleString()})</span>
                                        <span>• {m.requestCount} reqs</span>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB: TOKENS & MODEL ANALYTICS */}
            {activeTab === 'TOKENS' && (() => {
              const currentModels = analyticsScope === 'ide'
                ? (aggregateUsage.ideKeysUsage?.activeModels || [])
                : aggregateUsage.activeModels;

              const currentTotal = analyticsScope === 'ide'
                ? (aggregateUsage.ideKeysUsage?.totalTokens || 0)
                : aggregateUsage.totalTokens;

              const currentPrompt = analyticsScope === 'ide'
                ? (aggregateUsage.ideKeysUsage?.promptTokens || 0)
                : aggregateUsage.promptTokens;

              const currentCompletion = analyticsScope === 'ide'
                ? (aggregateUsage.ideKeysUsage?.completionTokens || 0)
                : aggregateUsage.completionTokens;

              const filteredModels = currentModels.filter((m) => {
                if (!tokenModelSearch.trim()) return true;
                const q = tokenModelSearch.toLowerCase();
                return (m.modelName || '').toLowerCase().includes(q) || m.modelId.toLowerCase().includes(q);
              });

              const getBadge = (modelId: string) => {
                if (modelId.startsWith('local-gguf:')) {
                  const raw = modelId.replace('local-gguf:', '').replace(/\.gguf$/i, '');
                  const qMatch = raw.match(/Q[0-9]_[A-Z0-9_]+/i);
                  return {
                    provider: 'Local GGUF',
                    tag: qMatch ? qMatch[0] : 'Inference',
                    badgeColor: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/60'
                  };
                }
                if (modelId.startsWith('qwen')) {
                  return {
                    provider: 'Ollama',
                    tag: 'Local 7B',
                    badgeColor: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200/60 dark:border-cyan-800/60'
                  };
                }
                if (modelId.startsWith('gemini')) {
                  const isLite = modelId.includes('lite');
                  return {
                    provider: 'Google AI',
                    tag: isLite ? 'Flash Lite' : 'Flash Cloud',
                    badgeColor: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200/60 dark:border-blue-800/60'
                  };
                }
                if (modelId.includes('mistral') || modelId.includes('codestral')) {
                  return {
                    provider: 'Mistral AI',
                    tag: 'Frontier Code',
                    badgeColor: 'bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border-orange-200/60 dark:border-orange-800/60'
                  };
                }
                return {
                  provider: 'AI Provider',
                  tag: 'Inference',
                  badgeColor: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                };
              };

              return (
                <div className="space-y-5 max-w-2xl animate-in fade-in duration-200">
                  {/* Header KPI summary cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {/* Total Tokens */}
                    <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1e1e1e] border border-neutral-200/80 dark:border-neutral-800 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Total Tokens</span>
                        <div className="w-6 h-6 rounded-lg bg-purple-100 dark:bg-purple-950/80 flex items-center justify-center text-purple-600 dark:text-purple-400">
                          <Gauge className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <div>
                        <div className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
                          {currentTotal.toLocaleString()}
                        </div>
                        <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                          Verified volume
                        </p>
                      </div>
                    </div>

                    {/* Prompt Input */}
                    <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1e1e1e] border border-neutral-200/80 dark:border-neutral-800 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Prompt Input</span>
                        <div className="w-6 h-6 rounded-lg bg-blue-100 dark:bg-blue-950/80 flex items-center justify-center text-blue-600 dark:text-blue-400">
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <div>
                        <div className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
                          {currentPrompt.toLocaleString()}
                        </div>
                        <p className="text-[10px] text-blue-600 dark:text-blue-400 mt-0.5 font-medium">
                          {currentTotal > 0 ? ((currentPrompt / currentTotal) * 100).toFixed(1) + '% input share' : '0%'}
                        </p>
                      </div>
                    </div>

                    {/* Completion Out */}
                    <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1e1e1e] border border-neutral-200/80 dark:border-neutral-800 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Completion Out</span>
                        <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <div>
                        <div className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
                          {currentCompletion.toLocaleString()}
                        </div>
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5 font-medium">
                          {currentTotal > 0 ? ((currentCompletion / currentTotal) * 100).toFixed(1) + '% output share' : '0%'}
                        </p>
                      </div>
                    </div>

                    {/* Active Models */}
                    <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1e1e1e] border border-neutral-200/80 dark:border-neutral-800 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Active Models</span>
                        <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-950/80 flex items-center justify-center text-amber-600 dark:text-amber-400">
                          <Cpu className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <div>
                        <div className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
                          {currentModels.length}
                        </div>
                        <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                          Models utilized
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Main Analytics Container */}
                  <div className="p-4 rounded-2xl bg-[#fafafa] dark:bg-[#202020] border border-[#e5e5e5] dark:border-neutral-800 space-y-4 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-neutral-200/60 dark:border-neutral-800">
                      <div>
                        <h3 className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                          <BarChart2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                          <span>Model Token Analytics & Usage Manager</span>
                        </h3>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                          Verified real token consumption across active models and interfaces.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Scope Toggle: All Workspace vs IDE Virtual Keys */}
                        <div className="flex items-center bg-neutral-200/70 dark:bg-neutral-800/80 p-0.5 rounded-lg border border-neutral-300/40 dark:border-neutral-700/50 text-[10px]">
                          <button
                            type="button"
                            onClick={() => setAnalyticsScope('all')}
                            className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                              analyticsScope === 'all'
                                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs'
                                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                            }`}
                          >
                            All Models ({aggregateUsage.activeModels.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setAnalyticsScope('ide')}
                            className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                              analyticsScope === 'ide'
                                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs'
                                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                            }`}
                          >
                            IDE Keys ({aggregateUsage.ideKeysUsage?.activeModels?.length || 0})
                          </button>
                        </div>

                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 shrink-0">
                          {analyticsScope === 'ide'
                            ? `${aggregateUsage.ideKeysUsage?.activeModels?.length || 0} IDE MODELS`
                            : `${aggregateUsage.activeModels.length} MODELS USED`}
                        </span>
                      </div>
                    </div>

                    {/* Quick Search within Models if 3+ models */}
                    {currentModels.length > 2 && (
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={tokenModelSearch}
                          onChange={(e) => setTokenModelSearch(e.target.value)}
                          placeholder="Filter models by name or id..."
                          className="w-full bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700/80 rounded-xl pl-8.5 pr-3 py-1.5 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-purple-400 shadow-2xs"
                        />
                      </div>
                    )}

                    {filteredModels.length === 0 ? (
                      <div className="p-6 text-center rounded-xl bg-white dark:bg-[#181818] border border-dashed border-neutral-200 dark:border-neutral-700 space-y-2">
                        <BarChart2 className="w-8 h-8 text-neutral-300 dark:text-neutral-600 mx-auto" />
                        <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          {tokenModelSearch ? 'No models match your search' : 'No model token consumption recorded yet'}
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
                          {tokenModelSearch
                            ? `Try clearing your search "${tokenModelSearch}" to see all models.`
                            : 'Models will automatically appear here as they process tokens in your workspace.'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredModels.map((modelStat) => {
                          const sharePercent = currentTotal > 0
                            ? ((modelStat.totalTokens / currentTotal) * 100).toFixed(1)
                            : '0.0';

                          const badgeInfo = getBadge(modelStat.modelId);

                          return (
                            <div
                              key={modelStat.modelId}
                              className="p-4 rounded-2xl bg-white dark:bg-[#1c1c1c] border border-neutral-200/80 dark:border-neutral-800 shadow-2xs hover:shadow-xs hover:border-purple-300 dark:hover:border-purple-800/60 transition-all space-y-3"
                            >
                              {/* Top Row: Name, Provider Pill, Monospace Tag & Token Count */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap min-w-0">
                                  <span className="font-bold text-neutral-900 dark:text-white text-xs">
                                    {modelStat.modelName || modelStat.modelId}
                                  </span>

                                  {/* Provider & Tech Pill */}
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${badgeInfo.badgeColor}`}>
                                    {badgeInfo.provider} • {badgeInfo.tag}
                                  </span>

                                  {/* Model ID Monospace Badge with Safe Truncate */}
                                  <span
                                    title={modelStat.modelId}
                                    className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded border border-neutral-200/50 dark:border-neutral-700/50 max-w-[200px] truncate"
                                  >
                                    {modelStat.modelId}
                                  </span>
                                </div>

                                {/* Right Side: Volume Share & Total Tokens */}
                                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200/50 dark:border-purple-800/50">
                                    {sharePercent}% of total volume
                                  </span>
                                  <div className="text-xs font-bold text-neutral-900 dark:text-white">
                                    {modelStat.totalTokens.toLocaleString()}{' '}
                                    <span className="text-[10px] font-normal text-neutral-500">tokens</span>
                                  </div>
                                </div>
                              </div>

                              {/* Progress Bar (High-Contrast Track + Vibrant Purple-to-Indigo Gradient) */}
                              <div className="w-full h-2 bg-neutral-100 dark:bg-neutral-800/90 rounded-full overflow-hidden p-0.5 border border-neutral-200/60 dark:border-neutral-700/60">
                                <div
                                  className="h-full rounded-full transition-all duration-500 shadow-xs"
                                  style={{
                                    width: `${Math.max(2, Math.min(100, Number(sharePercent)))}%`,
                                    background: 'linear-gradient(90deg, #9333ea 0%, #6366f1 100%)'
                                  }}
                                />
                              </div>

                              {/* Bottom Metrics: Chips & Last Active */}
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600 dark:text-neutral-400 pt-0.5">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <span className="inline-flex items-center gap-1 bg-neutral-50 dark:bg-neutral-800/60 px-2 py-0.5 rounded-md border border-neutral-200/60 dark:border-neutral-700/60">
                                    <ArrowDownLeft className="w-3 h-3 text-blue-500" />
                                    Prompt In: <strong className="text-neutral-900 dark:text-neutral-100 ml-0.5">{modelStat.promptTokens.toLocaleString()}</strong>
                                  </span>
                                  <span className="inline-flex items-center gap-1 bg-neutral-50 dark:bg-neutral-800/60 px-2 py-0.5 rounded-md border border-neutral-200/60 dark:border-neutral-700/60">
                                    <ArrowUpRight className="w-3 h-3 text-emerald-500" />
                                    Completion Out: <strong className="text-neutral-900 dark:text-neutral-100 ml-0.5">{modelStat.completionTokens.toLocaleString()}</strong>
                                  </span>
                                  <span className="inline-flex items-center gap-1 bg-neutral-50 dark:bg-neutral-800/60 px-2 py-0.5 rounded-md border border-neutral-200/60 dark:border-neutral-700/60">
                                    <Activity className="w-3 h-3 text-purple-500" />
                                    Requests: <strong className="text-neutral-900 dark:text-neutral-100 ml-0.5">{modelStat.requestCount}</strong>
                                  </span>
                                </div>

                                {modelStat.lastUsedAt && (
                                  <span className="text-[10px] text-neutral-400 dark:text-neutral-500">
                                    Last active: {new Date(modelStat.lastUsedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* TAB 6: DATA CONTROLS */}
            {activeTab === 'DATA' && (
              <div className="space-y-4 max-w-xl">
                <div className="flex items-center justify-between py-3 border-b border-[#f0f0f0]">
                  <div>
                    <div className="font-medium text-neutral-900 text-xs">Chat History & Grounding</div>
                    <div className="text-[11px] text-neutral-500">Save and persist conversation transcripts</div>
                  </div>
                  <button className="px-3 py-1.5 rounded-xl border border-[#e5e5e5] text-neutral-700 hover:bg-neutral-100 text-xs font-medium cursor-pointer">
                    Export All
                  </button>
                </div>

                <div className="flex items-center justify-between py-3 border-b border-[#f0f0f0]">
                  <div>
                    <div className="font-medium text-rose-700 text-xs">Clear Conversation Cache</div>
                    <div className="text-[11px] text-neutral-500">Reset local memory ledger and cached prompt tokens</div>
                  </div>
                  <button className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-medium cursor-pointer">
                    Clear Cache
                  </button>
                </div>
              </div>
            )}

            {/* TAB 7: SECURITY */}
            {activeTab === 'SECURITY' && (
              <div className="space-y-4 max-w-xl">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold text-xs">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Process Isolation Active</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 leading-relaxed">
                    All terminal and Python executions are encapsulated inside sub-processes with 30s timeouts, bounded memory caps, and defensive policy evaluation.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <MfaSetupModal
        isOpen={isMfaModalOpen}
        onClose={() => setIsMfaModalOpen(false)}
        onStatusChange={(active) => setIsMfaEnabled(active)}
      />
    </div>
  );
};
