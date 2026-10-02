'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  Download,
  HardDrive,
  Cpu,
  CheckCircle,
  Play,
  Square,
  Sparkles,
  RefreshCw,
  FolderOpen,
  ArrowRight,
  Shield,
  Code,
  Eye,
  Zap,
  Check,
  Filter,
  SlidersHorizontal,
  ChevronDown,
  Layers,
  Heart,
  Calendar,
  Layers2,
  Edit2,
  Trash2,
  Plus
} from 'lucide-react';
import { ModelRecord } from '@/lib/types';

interface ModelsLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  models: ModelRecord[];
  activeModelId: string;
  onSelectModel: (id: string) => void;
  onRefreshModels: () => Promise<void>;
}

interface LocalGgufFile {
  name: string;
  path: string;
  sizeBytes: number;
  sizeMb: number;
  quantization?: string;
  parameters?: string;
  isVision?: boolean;
  architecture?: string;
}

interface HfModelResult {
  id: string;
  author: string;
  name: string;
  downloads: number;
  likes: number;
  tags: string[];
  description?: string;
  recommendedGguf?: string;
  isVision?: boolean;
  task?: string;
  parameters?: string;
  updatedTime?: string;
}

export const ModelsLibraryModal: React.FC<ModelsLibraryModalProps> = ({
  isOpen,
  onClose,
  models,
  activeModelId,
  onSelectModel,
  onRefreshModels
}) => {
  const [activeTab, setActiveTab] = useState<'installed' | 'hf' | 'local'>('installed');
  const [installedSearch, setInstalledSearch] = useState('');
  const [showModelForm, setShowModelForm] = useState(false);
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [modelFormData, setModelFormData] = useState<{
    id: string;
    name: string;
    displayName: string;
    providerId: string;
    contextLength: number;
    parameters: string;
    description: string;
    tags: string;
  }>({
    id: '',
    name: '',
    displayName: '',
    providerId: 'prov-gemini',
    contextLength: 1048576,
    parameters: 'Custom',
    description: '',
    tags: 'custom, cloud'
  });
  const [localGgufs, setLocalGgufs] = useState<LocalGgufFile[]>([]);
  const [activeLlamafileModel, setActiveLlamafileModel] = useState<string | null>(null);
  const [isLoadingGguf, setIsLoadingGguf] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleOpenAddModel = () => {
    setIsEditingExisting(false);
    setModelFormData({
      id: '',
      name: '',
      displayName: '',
      providerId: 'prov-gemini',
      contextLength: 1048576,
      parameters: 'Frontier AI',
      description: '',
      tags: 'custom, cloud'
    });
    setShowModelForm(true);
  };

  const handleOpenEditModel = (m: ModelRecord) => {
    setIsEditingExisting(true);
    setModelFormData({
      id: m.id,
      name: m.name,
      displayName: m.displayName || m.name,
      providerId: m.providerId,
      contextLength: m.contextLength || 32768,
      parameters: m.parameters || 'Standard',
      description: m.description || '',
      tags: m.tags?.join(', ') || ''
    });
    setShowModelForm(true);
  };

  const handleSaveModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelFormData.id.trim() || !modelFormData.displayName.trim()) return;

    const payload = {
      id: modelFormData.id.trim(),
      name: modelFormData.name.trim() || modelFormData.id.trim(),
      displayName: modelFormData.displayName.trim(),
      providerId: modelFormData.providerId,
      contextLength: Number(modelFormData.contextLength) || 32768,
      parameters: modelFormData.parameters.trim() || 'Custom',
      description: modelFormData.description.trim(),
      tags: modelFormData.tags.split(',').map((t) => t.trim()).filter(Boolean),
      isLocal: modelFormData.providerId === 'prov-ollama' || modelFormData.providerId === 'prov-llamacpp'
    };

    try {
      const url = '/api/models';
      const method = isEditingExisting ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setShowModelForm(false);
        setStatusMessage(isEditingExisting ? 'Model updated successfully!' : 'Model added successfully!');
        await onRefreshModels();
      }
    } catch (err: unknown) {
      setStatusMessage(`Error saving model: ${(err as Error).message}`);
    }
  };

  const handleDeleteModel = async (modelId: string) => {
    if (!confirm(`Are you sure you want to remove model "${modelId}"?`)) return;
    try {
      const res = await fetch(`/api/models?id=${encodeURIComponent(modelId)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setStatusMessage('Model removed.');
        await onRefreshModels();
      }
    } catch (err: unknown) {
      setStatusMessage(`Error removing: ${(err as Error).message}`);
    }
  };

  const getProviderBadge = (providerId: string, providerName?: string) => {
    if (providerName) {
      return { label: providerName, color: 'bg-blue-50 text-blue-800 border-blue-200' };
    }
    switch (providerId) {
      case 'prov-gemini':
        return { label: 'Google AI Studio', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'prov-llamacpp':
        return { label: 'Local Llamafile', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'prov-ollama':
        return { label: 'Ollama Local', color: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'prov-openai':
        return { label: 'OpenAI API', color: 'bg-teal-50 text-teal-700 border-teal-200' };
      case 'prov-groq':
        return { label: 'Groq Cloud', color: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'prov-deepseek':
        return { label: 'DeepSeek API', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'prov-anthropic':
        return { label: 'Anthropic Claude', color: 'bg-orange-50 text-orange-700 border-orange-200' };
      case 'prov-openrouter':
        return { label: 'OpenRouter', color: 'bg-violet-50 text-violet-700 border-violet-200' };
      default:
        return { label: providerId, color: 'bg-neutral-100 text-neutral-700 border-neutral-200' };
    }
  };

  const filteredInstalledModels = models.filter((m) => {
    const q = installedSearch.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      (m.displayName && m.displayName.toLowerCase().includes(q)) ||
      m.id.toLowerCase().includes(q) ||
      (m.providerName && m.providerName.toLowerCase().includes(q)) ||
      m.providerId.toLowerCase().includes(q) ||
      (m.description && m.description.toLowerCase().includes(q))
    );
  });

  // Hugging Face Store state (Hugging Face exact layout)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTask, setSelectedTask] = useState<string>('All');
  const [selectedParam, setSelectedParam] = useState<string>('All');
  const [selectedLibrary, setSelectedLibrary] = useState<string>('GGUF');
  const [selectedApp, setSelectedApp] = useState<string>('llamafile');
  const [inferenceOnly, setInferenceOnly] = useState(true);
  const [sortBy, setSortBy] = useState<'trending' | 'downloads' | 'likes'>('trending');
  const [hfModels, setHfModels] = useState<HfModelResult[]>([]);
  const [isSearchingHf, setIsSearchingHf] = useState(false);
  const [downloadingModelId, setDownloadingModelId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

  // Load local GGUF models & probe llamafile status
  const fetchLocalGgufs = async () => {
    try {
      const res = await fetch('/api/models/load-gguf');
      const data = await res.json();
      setLocalGgufs(data.availableGgufs || []);
      if (data.online && data.currentModel) {
        setActiveLlamafileModel(data.currentModel);
      } else {
        setActiveLlamafileModel(null);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchLocalGgufs();
      fetchHfModels();
    }
  }, [isOpen]);

  const fetchHfModels = async (query = searchQuery) => {
    setIsSearchingHf(true);
    try {
      const q = query.trim() || 'gguf';
      const res = await fetch(`/api/models/hf-search?query=${encodeURIComponent(q)}&category=${selectedTask.toLowerCase()}`);
      const data = await res.json();
      setHfModels(data.results || getCuratedHfModels());
    } catch {
      setHfModels(getCuratedHfModels());
    } finally {
      setIsSearchingHf(false);
    }
  };

  const getCuratedHfModels = (): HfModelResult[] => {
    return [
      {
        id: 'HauhauCS/Gemma-4-E2B-Uncensored-HauhauCS-Aggressive',
        author: 'HauhauCS',
        name: 'Gemma-4-E2B-Uncensored-Aggressive',
        downloads: 135418,
        likes: 304,
        task: 'Image-Text-to-Text',
        parameters: '2B',
        updatedTime: 'Updated 2 days ago',
        tags: ['vision', 'multimodal', 'image-to-text', 'uncensored', 'gemma4', 'real-brain'],
        description: 'Lossless Gemma 4 E2B uncensored reasoning brain. Pairs with mmproj-Gemma-4-E2B-Uncensored-HauhauCS-Aggressive-f16.gguf for real-time vision inference.',
        recommendedGguf: 'Gemma-4-E2B-Uncensored-HauhauCS-Aggressive-Q6_K_P.gguf',
        isVision: true
      },
      {
        id: 'Qwen/Qwen2-VL-2B-Instruct-GGUF',
        author: 'Qwen',
        name: 'Qwen2-VL-2B-Instruct',
        downloads: 245000,
        likes: 1840,
        task: 'Image-Text-to-Text',
        parameters: '2B',
        updatedTime: 'Updated 5 days ago',
        tags: ['vision', 'multimodal', 'image-to-text', '2B'],
        description: 'Ultra-fast 2B multimodal vision model. Analyzes UI screenshots, charts, diagrams, and photos offline.',
        recommendedGguf: 'qwen2-vl-2b-instruct-q4_k_m.gguf',
        isVision: true
      },
      {
        id: 'Qwen/Qwen2.5-Coder-7B-Instruct-GGUF',
        author: 'Qwen',
        name: 'Qwen2.5-Coder-7B-Instruct',
        downloads: 671000,
        likes: 14300,
        task: 'Text Generation',
        parameters: '7B',
        updatedTime: 'Updated 12 days ago',
        tags: ['code', 'python', 'typescript', '7B', 'coding-powerhouse'],
        description: 'State-of-the-art coding powerhouse. Specialized in Python, TypeScript, algorithms, and modular architecture.',
        recommendedGguf: 'qwen2.5-coder-7b-instruct-q4_k_m.gguf'
      },
      {
        id: 'bartowski/Llama-3.2-3B-Instruct-GGUF',
        author: 'bartowski',
        name: 'Llama-3.2-3B-Instruct',
        downloads: 820000,
        likes: 3120,
        task: 'Text Generation',
        parameters: '3B',
        updatedTime: 'Updated 8 days ago',
        tags: ['llama3', 'fast', 'chat', '3B'],
        description: 'Meta Llama 3.2 3B Instruct model. Extremely fast with low RAM consumption.',
        recommendedGguf: 'Llama-3.2-3B-Instruct-Q4_K_M.gguf'
      },
      {
        id: 'microsoft/Phi-3.5-mini-instruct-GGUF',
        author: 'microsoft',
        name: 'Phi-3.5-mini-instruct',
        downloads: 380000,
        likes: 1950,
        task: 'Text Generation',
        parameters: '3.8B',
        updatedTime: 'Updated 14 days ago',
        tags: ['reasoning', 'microsoft', 'phi', 'math'],
        description: 'State-of-the-art reasoning model for math, coding, and logical deductions.',
        recommendedGguf: 'Phi-3.5-mini-instruct-Q4_K_M.gguf'
      },
      {
        id: 'deepseek-ai/DeepSeek-Coder-V2-Lite-Instruct-GGUF',
        author: 'deepseek-ai',
        name: 'DeepSeek-Coder-V2-Lite',
        downloads: 480000,
        likes: 6070,
        task: 'Text Generation',
        parameters: '16B',
        updatedTime: 'Updated 6 days ago',
        tags: ['coding', 'deepseek', 'moe', 'python'],
        description: 'Mixture of Experts coding intelligence with 128k context window support.',
        recommendedGguf: 'DeepSeek-Coder-V2-Lite-Instruct-Q4_K_M.gguf'
      }
    ];
  };

  // Filter HF models
  const filteredHfModels = hfModels.filter((m) => {
    if (selectedTask !== 'All') {
      if (selectedTask === 'Image-Text-to-Text' && !m.isVision) return false;
      if (selectedTask === 'Text Generation' && m.isVision) return false;
      if (selectedTask === 'Code Generation' && !m.tags.includes('code') && !m.tags.includes('coding')) return false;
    }
    if (selectedParam !== 'All') {
      if (selectedParam === '< 1B' && m.parameters && !m.parameters.includes('0.') && !m.parameters.includes('1B')) return false;
      if (selectedParam === '2B - 3B' && (!m.parameters || (!m.parameters.includes('2B') && !m.parameters.includes('3B')))) return false;
      if (selectedParam === '7B - 8B' && (!m.parameters || (!m.parameters.includes('7B') && !m.parameters.includes('8B')))) return false;
      if (selectedParam === '14B+' && (!m.parameters || (!m.parameters.includes('14B') && !m.parameters.includes('16B') && !m.parameters.includes('27B') && !m.parameters.includes('70B')))) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return m.name.toLowerCase().includes(q) || m.author.toLowerCase().includes(q) || m.tags.some(t => t.toLowerCase().includes(q));
    }
    return true;
  });

  // Handle activating GGUF via llamafile
  const handleActivateGguf = async (gguf: LocalGgufFile) => {
    setIsLoadingGguf(true);
    setStatusMessage(`Starting llamafile engine with ${gguf.name}...`);
    try {
      const res = await fetch('/api/models/load-gguf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: gguf.name, action: 'start' })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage(`Successfully activated ${gguf.name} on local port 8080!`);
        setActiveLlamafileModel(gguf.name);
        await onRefreshModels();
        onSelectModel(`local-gguf:${gguf.name}`);
      } else {
        setStatusMessage(`Failed: ${data.message || 'Error starting llamafile'}`);
      }
    } catch (err: unknown) {
      setStatusMessage(`Error: ${(err as Error).message}`);
    } finally {
      setIsLoadingGguf(false);
      fetchLocalGgufs();
    }
  };

  const handleDeactivateGguf = async () => {
    setIsLoadingGguf(true);
    setStatusMessage('Stopping local llamafile server...');
    try {
      await fetch('/api/models/load-gguf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'stop' })
      });
      setActiveLlamafileModel(null);
      setStatusMessage('Local llamafile server stopped.');
      await onRefreshModels();
    } catch (err: unknown) {
      setStatusMessage(`Error stopping: ${(err as Error).message}`);
    } finally {
      setIsLoadingGguf(false);
      fetchLocalGgufs();
    }
  };

  // Handle downloading model from Hugging Face
  const handleDownloadModel = async (model: HfModelResult) => {
    setDownloadingModelId(model.id);
    setDownloadProgress(10);
    setStatusMessage(`Connecting to Hugging Face repository ${model.id}...`);

    try {
      const interval = setInterval(() => {
        setDownloadProgress((prev) => (prev < 90 ? prev + 15 : prev));
      }, 700);

      const res = await fetch('/api/models/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: model.id,
          fileName: model.recommendedGguf || `${model.name.toLowerCase()}.gguf`
        })
      });

      clearInterval(interval);
      setDownloadProgress(100);

      const data = await res.json();
      if (res.ok) {
        setStatusMessage(`Model installed! Saved to ./models_store/${model.recommendedGguf || model.name}`);
        await fetchLocalGgufs();
        await onRefreshModels();
      } else {
        setStatusMessage(`Note: ${data.message || 'Download queued in models_store'}`);
      }
    } catch (err: unknown) {
      setStatusMessage(`Download error: ${(err as Error).message}`);
    } finally {
      setDownloadingModelId(null);
      setTimeout(() => setDownloadProgress(0), 3000);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in duration-150 select-none cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-white dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-800 rounded-3xl shadow-2xl flex flex-col h-[90vh] max-h-[820px] overflow-hidden text-[#0d0d0d] dark:text-[#ececec] cursor-default"
      >
        
        {/* 1. Top Hugging Face Themed Header */}
        <div className="px-6 py-3.5 border-b border-[#e5e5e5] dark:border-neutral-800 flex items-center justify-between bg-[#fafafa] dark:bg-[#1c1c1c]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🤗</span>
              <span className="font-bold text-base text-neutral-900 dark:text-white tracking-tight">Hugging Face</span>
              <span className="text-xs text-neutral-400 font-medium">| Models Hub</span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 ml-4">
              <button
                onClick={() => setActiveTab('installed')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'installed'
                    ? 'shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                }`}
                style={activeTab === 'installed' ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
              >
                <span>Workspace Models ({models.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('hf')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'hf'
                    ? 'shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                }`}
                style={activeTab === 'hf' ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
              >
                🤗 Hugging Face Directory
              </button>
              <button
                onClick={() => setActiveTab('local')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'local'
                    ? 'shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                }`}
                style={activeTab === 'local' ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Installed GGUFs ({localGgufs.length})</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                fetchLocalGgufs();
                onRefreshModels();
              }}
              className="p-1.5 rounded-full hover:bg-neutral-200/60 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
              title="Rescan models_store"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-neutral-200/60 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Alert Banner */}
        {statusMessage && (
          <div className="px-6 py-2 bg-neutral-100 dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700 text-xs text-neutral-800 dark:text-neutral-200 flex items-center justify-between">
            <span>{statusMessage}</span>
            <button onClick={() => setStatusMessage(null)} className="text-neutral-400 hover:text-neutral-700 dark:hover:text-white">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* 2. Main Content Area */}
        {activeTab === 'installed' ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {/* Top Toolbar: Search + Add Model Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-100 dark:border-neutral-800">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search models by name, ID, or provider..."
                  value={installedSearch}
                  onChange={(e) => setInstalledSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#e5e5e5] dark:border-neutral-700 bg-[#fafafa] dark:bg-[#252525] text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-400 focus:bg-white dark:focus:bg-[#202020] transition-colors"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleOpenAddModel}
                  className="px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 shadow-sm"
                  style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Model</span>
                </button>
              </div>
            </div>

            {/* Model Cards List */}
            {filteredInstalledModels.length === 0 ? (
              <div className="p-12 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl text-center space-y-3 bg-[#fafafa] dark:bg-[#1e1e1e]">
                <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 mx-auto flex items-center justify-center text-neutral-400">
                  <Cpu className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-neutral-800 dark:text-neutral-200">No models found</h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto mt-1">
                    Try another search query or click &ldquo;Add Custom Model&rdquo; to configure a new model.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredInstalledModels.map((model) => {
                  const badge = getProviderBadge(model.providerId, model.providerName);
                  const isSelected = activeModelId === model.id;

                  return (
                    <div
                      key={model.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        isSelected
                          ? 'shadow-sm'
                          : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#202020] hover:border-neutral-300 dark:hover:border-neutral-700'
                      }`}
                      style={isSelected ? { borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-soft)' } : undefined}
                    >
                      {/* Left: Model Info */}
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`w-2.5 h-2.5 rounded-full ${
                              isSelected ? 'animate-pulse' : 'bg-neutral-400 dark:bg-neutral-600'
                            }`}
                            style={isSelected ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                          />
                          <h4 className="font-bold text-sm text-neutral-900 dark:text-white tracking-tight">
                            {model.displayName || model.name}
                          </h4>
                          <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded border border-neutral-200 dark:border-neutral-700">
                            {model.id}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.color}`}>
                            {badge.label}
                          </span>
                          {model.parameters && (
                            <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-[10px] font-medium border border-neutral-200 dark:border-neutral-700">
                              {model.parameters}
                            </span>
                          )}
                        </div>

                        {model.description && (
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-1">
                            {model.description}
                          </p>
                        )}

                        <div className="flex items-center gap-3 text-[11px] text-neutral-500 dark:text-neutral-400 flex-wrap">
                          <span>
                            Context:{' '}
                            <strong className="text-neutral-700 dark:text-neutral-300 font-semibold">
                              {model.contextLength ? `${model.contextLength.toLocaleString()} tokens` : 'Standard'}
                            </strong>
                          </span>
                          {model.tags && model.tags.length > 0 && (
                            <>
                              <span>•</span>
                              <div className="flex items-center gap-1">
                                {model.tags.map((t) => (
                                  <span key={t} className="px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 text-[10px]">
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2 flex-shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-neutral-100 dark:border-neutral-800">
                        <button
                          onClick={() => handleOpenEditModel(model)}
                          className="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:border-neutral-900 dark:hover:border-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                          title="Edit model configuration"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-400" />
                          <span>Edit</span>
                        </button>

                        <button
                          onClick={() => handleDeleteModel(model.id)}
                          className="p-2 rounded-xl border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-medium transition-colors cursor-pointer"
                          title="Remove model"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => {
                            onSelectModel(model.id);
                            onClose();
                          }}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                            isSelected
                              ? 'shadow-sm'
                              : 'bg-neutral-900 hover:bg-black dark:bg-neutral-800 dark:hover:bg-neutral-700 text-white'
                          }`}
                          style={isSelected ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isSelected ? 'Active Model' : 'Select'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'hf' ? (
          <div className="flex-1 flex overflow-hidden">
            {/* Left Filter Sidebar (Image 2 style) */}
            <div className="w-64 border-r border-[#e5e5e5] dark:border-neutral-800 bg-[#fafafa] dark:bg-[#141414] p-4 overflow-y-auto space-y-5 flex-shrink-0 text-xs">
              
              {/* Tasks Section */}
              <div className="space-y-2">
                <span className="font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider text-[11px]">
                  Tasks
                </span>
                <div className="space-y-1">
                  {[
                    { label: 'All', id: 'All' },
                    { label: 'Text Generation', id: 'Text Generation' },
                    { label: 'Image-Text-to-Text', id: 'Image-Text-to-Text', isVision: true },
                    { label: 'Code Generation', id: 'Code Generation' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setSelectedTask(t.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer ${
                        selectedTask === t.id
                          ? 'font-medium shadow-xs'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                      style={selectedTask === t.id ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' } : undefined}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        {t.isVision && <Eye className="w-3 h-3 text-blue-500" />}
                        <span className="truncate">{t.label}</span>
                      </div>
                      {selectedTask === t.id && <Check className="w-3 h-3" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Parameters Slider / Filter */}
              <div className="space-y-2 pt-2 border-t border-[#e5e5e5] dark:border-neutral-800">
                <span className="font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider text-[11px]">
                  Parameters
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {['All', '< 1B', '2B - 3B', '7B - 8B', '14B+'].map((p) => (
                    <button
                      key={p}
                      onClick={() => setSelectedParam(p)}
                      className={`px-2 py-1 rounded-lg text-center transition-colors cursor-pointer border ${
                        selectedParam === p
                          ? 'font-medium shadow-xs'
                          : 'bg-white dark:bg-[#1e1e1e] text-neutral-600 dark:text-neutral-300 border-[#e5e5e5] dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                      style={selectedParam === p ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)', borderColor: 'var(--accent-primary)' } : undefined}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Libraries Section */}
              <div className="space-y-2 pt-2 border-t border-[#e5e5e5] dark:border-neutral-800">
                <span className="font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider text-[11px]">
                  Libraries & Formats
                </span>
                <div className="space-y-1">
                  {['GGUF (Quantized)', 'Transformers', 'PyTorch'].map((lib) => (
                    <button
                      key={lib}
                      onClick={() => setSelectedLibrary(lib)}
                      className={`w-full px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer flex items-center justify-between ${
                        selectedLibrary === lib
                          ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-850 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      <span>{lib}</span>
                      {selectedLibrary === lib && <Check className="w-3 h-3 text-neutral-900 dark:text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Apps / Runtimes */}
              <div className="space-y-2 pt-2 border-t border-[#e5e5e5] dark:border-neutral-800">
                <span className="font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider text-[11px]">
                  Local Runtimes
                </span>
                <div className="space-y-1">
                  {['llamafile (Bundled)', 'llama.cpp', 'Ollama'].map((app) => (
                    <button
                      key={app}
                      onClick={() => setSelectedApp(app)}
                      className={`w-full px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer flex items-center justify-between ${
                        selectedApp === app
                          ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-850 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      <span>{app}</span>
                      {selectedApp === app && <Check className="w-3 h-3 text-neutral-900 dark:text-white" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Main Model Directory Area */}
            <div className="flex-1 flex flex-col overflow-hidden bg-white dark:bg-[#161616]">
              {/* Directory Top Bar */}
              <div className="p-4 border-b border-[#e5e5e5] dark:border-neutral-800 bg-white dark:bg-[#181818] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  {/* Model Count Tag */}
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-neutral-900 dark:text-white">
                      Models <span className="text-neutral-400 font-normal">3,049,013</span>
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full">
                      {filteredHfModels.length} filtered
                    </span>
                  </div>

                  {/* Filter by name input box (Hugging Face style) */}
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter by name..."
                      className="w-full bg-[#f4f4f4] dark:bg-[#222] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-neutral-400 focus:bg-white dark:focus:bg-[#282828] transition-all"
                    />
                  </div>

                  {/* Inference Available & Sort */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setInferenceOnly(!inferenceOnly)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer border ${
                        inferenceOnly
                          ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700 font-semibold'
                          : 'bg-white dark:bg-[#202020] text-neutral-600 dark:text-neutral-300 border-[#e5e5e5] dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span className="hidden sm:inline">Inference Available</span>
                    </button>

                    <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#e5e5e5] dark:border-neutral-700 text-xs text-neutral-700 dark:text-neutral-300 bg-white dark:bg-[#202020]">
                      <span className="text-neutral-400">Sort:</span>
                      <span className="font-semibold">Trending</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Models List (Hugging Face Card Layout) */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-neutral-50/50 dark:bg-[#141414]">
                {isSearchingHf ? (
                  <div className="h-48 flex items-center justify-center text-xs text-neutral-400 animate-pulse">
                    Querying Hugging Face directory...
                  </div>
                ) : filteredHfModels.length === 0 ? (
                  <div className="h-48 flex flex-col items-center justify-center text-center space-y-2">
                    <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">No models match current filter criteria</p>
                    <button
                      onClick={() => {
                        setSelectedTask('All');
                        setSelectedParam('All');
                        setSearchQuery('');
                      }}
                      className="text-xs hover:underline cursor-pointer"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  filteredHfModels.map((model) => {
                    const isDownloading = downloadingModelId === model.id;
                    const isLocal = localGgufs.some(
                      (g) =>
                        g.name.toLowerCase().includes(model.name.toLowerCase()) ||
                        (model.recommendedGguf && g.name === model.recommendedGguf)
                    );

                    return (
                      <div
                        key={model.id}
                        className="p-3.5 rounded-2xl border border-[#e5e5e5] dark:border-neutral-800 bg-white dark:bg-[#1e1e1e] hover:border-neutral-400 dark:hover:border-neutral-600 hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 select-none group"
                      >
                        {/* Model Info */}
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span 
                              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: 'var(--accent-primary)' }} 
                            />
                            <h4 className="font-semibold text-sm text-neutral-900 dark:text-white group-hover:text-neutral-700 dark:group-hover:text-neutral-300 transition-colors font-mono truncate">
                              {model.author}/<span className="font-bold">{model.name}</span>
                            </h4>
                            {model.task && (
                              <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-[10px] font-medium border border-neutral-200 dark:border-neutral-700">
                                {model.task}
                              </span>
                            )}
                            {model.parameters && (
                              <span className="px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-[10px] font-bold">
                                {model.parameters}
                              </span>
                            )}
                            {model.isVision && (
                              <span 
                                className="px-2 py-0.5 rounded-full text-[10px] font-semibold border flex items-center gap-1"
                                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)', borderColor: 'var(--accent-soft-border)' }}
                              >
                                <Eye className="w-2.5 h-2.5" />
                                Multimodal / Vision
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
                            {model.description}
                          </p>

                          {/* Metadata row: Updated time, Downloads, Likes */}
                          <div className="flex items-center gap-3 text-[11px] text-neutral-400 dark:text-neutral-500 pt-0.5">
                            <span>{model.updatedTime || 'Updated recently'}</span>
                            <span>•</span>
                            <span>{Math.round(model.downloads / 1000)}k downloads</span>
                            <span>•</span>
                            <span className="flex items-center gap-0.5">
                              <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
                              <span>{model.likes}</span>
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100 dark:border-neutral-800">
                          {isLocal ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800">
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Installed</span>
                            </span>
                          ) : (
                            <button
                              onClick={() => handleDownloadModel(model)}
                              disabled={isDownloading}
                              className="px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{isDownloading ? `${downloadProgress}%` : 'Download GGUF'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Installed Local GGUFs Tab */
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                  Local Storage Directory: <code className="text-xs bg-neutral-100 dark:bg-[#262626] px-2 py-0.5 rounded text-neutral-700 dark:text-neutral-300">./models_store/</code>
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Drop any `.gguf` file into this folder to execute directly via `llamafile-0.10.5.exe`.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={fetchLocalGgufs}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Rescan</span>
                </button>
              </div>
            </div>

            {localGgufs.length === 0 ? (
              <div className="p-8 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl text-center space-y-3 bg-[#fafafa] dark:bg-[#161616]">
                <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-[#222] mx-auto flex items-center justify-center text-neutral-400 dark:text-neutral-500">
                  <HardDrive className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-neutral-800 dark:text-neutral-200">No local GGUF models found</h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto mt-1">
                    Download a model from the <strong>Hugging Face Store</strong> tab or drop your `.gguf` file directly into the <code className="bg-neutral-100 dark:bg-[#262626] px-1.5 py-0.5 rounded text-neutral-700 dark:text-neutral-300">./models_store/</code> folder.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {localGgufs.map((gguf) => {
                  const isActive = activeLlamafileModel === gguf.name;
                  const isSelected = activeModelId === `local-gguf:${gguf.name}`;

                  return (
                    <div
                      key={gguf.name}
                      style={isActive ? { borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-soft)' } : {}}
                      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isActive
                          ? 'shadow-sm'
                          : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] hover:border-neutral-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            style={{ backgroundColor: isActive ? 'var(--accent-primary)' : undefined }}
                            className={`w-2.5 h-2.5 rounded-full ${
                              isActive ? 'animate-pulse' : 'bg-neutral-300 dark:bg-neutral-600'
                            }`}
                          />
                          <h4 className="font-semibold text-sm text-neutral-900 dark:text-white font-mono">
                            {gguf.name}
                          </h4>
                          {isActive && (
                            <span 
                              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)', borderColor: 'var(--accent-soft-border)' }}
                              className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                            >
                              ONLINE on :8080
                            </span>
                          )}
                          {gguf.isVision && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[10px] font-bold border border-blue-200 dark:border-blue-800 flex items-center gap-1">
                              <Eye className="w-2.5 h-2.5" />
                              VISION (mmproj paired)
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
                          <span>Size: {gguf.sizeMb > 1024 ? `${(gguf.sizeMb / 1024).toFixed(1)} GB` : `${gguf.sizeMb} MB`}</span>
                          <span>•</span>
                          <span>Format: {gguf.quantization || 'GGUF'}</span>
                          <span>•</span>
                          <span>Params: {gguf.parameters || 'Standard'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isActive ? (
                          <button
                            onClick={handleDeactivateGguf}
                            disabled={isLoadingGguf}
                            className="px-3.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                          >
                            <Square className="w-3.5 h-3.5 fill-rose-600 dark:fill-rose-400" />
                            <span>Stop Engine</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleActivateGguf(gguf)}
                            disabled={isLoadingGguf}
                            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                            className="px-3.5 py-1.5 rounded-xl hover:opacity-90 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Activate Model</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. Modal Footer */}
        <div className="px-6 py-3.5 border-t border-[#e5e5e5] dark:border-neutral-800 bg-[#fafafa] dark:bg-[#141414] flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-2">
            <span style={{ backgroundColor: 'var(--accent-primary)' }} className="w-2 h-2 rounded-full" />
            <span>Local runtime: `llamafile-0.10.5.exe`</span>
          </div>

          <button
            onClick={onClose}
            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
            className="px-5 py-2 rounded-full font-medium hover:opacity-90 transition-colors cursor-pointer shadow-sm"
          >
            Done
          </button>
        </div>

        {/* Add / Edit Model Form Modal Overlay */}
        {showModelForm && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-lg bg-white dark:bg-[#181818] rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between bg-[#fafafa] dark:bg-[#141414]">
                <div className="flex items-center gap-2.5">
                  <div 
                    style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                    className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs"
                  >
                    {isEditingExisting ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
                      {isEditingExisting ? 'Edit Model Configuration' : 'Add Custom Model'}
                    </h3>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {isEditingExisting
                        ? 'Update model details, context limits, and description'
                        : 'Register a new cloud or local AI model into your workspace'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowModelForm(false)}
                  className="p-1.5 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveModel} className="p-6 space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Model Identifier (API / Engine ID) *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isEditingExisting}
                    placeholder="e.g. gemini-3.6-flash or gpt-4o"
                    value={modelFormData.id}
                    onChange={(e) => setModelFormData({ ...modelFormData, id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222] text-neutral-900 dark:text-white font-mono text-xs focus:bg-white dark:focus:bg-[#262626] focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-500 disabled:opacity-60"
                  />
                  <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1">Exact name requested in API completions payloads.</p>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Display Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Google Gemini 1.5 Flash"
                    value={modelFormData.displayName}
                    onChange={(e) => setModelFormData({ ...modelFormData, displayName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222] text-neutral-900 dark:text-white text-xs focus:bg-white dark:focus:bg-[#262626] focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      Provider Routing *
                    </label>
                    <select
                      value={modelFormData.providerId}
                      onChange={(e) => setModelFormData({ ...modelFormData, providerId: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222] text-neutral-900 dark:text-white text-xs focus:bg-white dark:focus:bg-[#262626] focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-500"
                    >
                      <option value="prov-gemini">Google AI Studio (Gemini)</option>
                      <option value="prov-llamacpp">Local Llamafile (:8080)</option>
                      <option value="prov-ollama">Ollama Local (:11434)</option>
                      <option value="prov-openai">OpenAI API</option>
                      <option value="prov-groq">Groq Fast Inference</option>
                      <option value="prov-deepseek">DeepSeek API</option>
                      <option value="prov-anthropic">Anthropic Claude</option>
                      <option value="prov-openrouter">OpenRouter API</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      Context Length (Tokens)
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 1048576"
                      value={modelFormData.contextLength}
                      onChange={(e) => setModelFormData({ ...modelFormData, contextLength: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222] text-neutral-900 dark:text-white text-xs focus:bg-white dark:focus:bg-[#262626] focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      Parameters / Architecture
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Frontier AI / 8B / Q6_K_P"
                      value={modelFormData.parameters}
                      onChange={(e) => setModelFormData({ ...modelFormData, parameters: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222] text-neutral-900 dark:text-white text-xs focus:bg-white dark:focus:bg-[#262626] focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      Tags (comma separated)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. google, vision, fast"
                      value={modelFormData.tags}
                      onChange={(e) => setModelFormData({ ...modelFormData, tags: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222] text-neutral-900 dark:text-white text-xs focus:bg-white dark:focus:bg-[#262626] focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Short description of this model's capabilities..."
                    value={modelFormData.description}
                    onChange={(e) => setModelFormData({ ...modelFormData, description: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222] text-neutral-900 dark:text-white text-xs focus:bg-white dark:focus:bg-[#262626] focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-500 resize-none"
                  />
                </div>

                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowModelForm(false)}
                    className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }}
                    className="px-5 py-2 rounded-xl hover:opacity-90 font-semibold transition-colors shadow-sm cursor-pointer"
                  >
                    {isEditingExisting ? 'Update Model' : 'Save Model'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
