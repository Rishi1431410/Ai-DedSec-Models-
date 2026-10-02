'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar, isUsableBattleModel } from '@/components/layout/TopBar';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { Composer } from '@/components/chat/Composer';
import { ScheduledView } from '@/components/scheduled/ScheduledView';
import { ModelSelectorModal } from '@/components/modals/ModelSelectorModal';
import { ModelsLibraryModal } from '@/components/modals/ModelsLibraryModal';
import { CommandPalette } from '@/components/modals/CommandPalette';
import { FirstLaunchModal } from '@/components/modals/FirstLaunchModal';
import { SettingsModal } from '@/components/modals/SettingsModal';
import { HardwareDrawer } from '@/components/modals/HardwareDrawer';
import { MemoryLedgerDrawer } from '@/components/modals/MemoryLedgerDrawer';
import { ParameterControls, GenerationParameters, getAutoTuningForSystemMode } from '@/components/chat/ParameterControls';
import { FloatingActionDock } from '@/components/layout/FloatingActionDock';
import { SkillsModal } from '@/components/modals/SkillsModal';
import { VoiceAssistantModal } from '@/components/modals/VoiceAssistantModal';
import { SourcesDrawer } from '@/components/modals/SourcesDrawer';
import { AgentTaskHUD } from '@/components/chat/AgentTaskHUD';
import { DeveloperTraceDrawer } from '@/components/chat/DeveloperTraceDrawer';
import { AuthGate } from '@/components/auth/AuthGate';
import { LandingPage } from '@/components/landing/LandingPage';
import { AutoUpdateModal } from '@/components/modals/AutoUpdateModal';
import { AdminDashboardModal } from '@/components/admin/AdminDashboardModal';
import { HostingManagerModal } from '@/components/modals/HostingManagerModal';
import {
  Conversation,
  Workspace,
  ModelRecord,
  Message,
  SecurityScopeLevel,
  SourceItem,
  SystemMode,
  TaskState,
  ArtifactRecord,
  AgentRun,
  UserPublicProfile
} from '@/lib/types';
import { Sparkles, Shield, Code, Terminal, Zap, Loader2, Megaphone, X, ChevronDown } from 'lucide-react';
import { DedsecBrand } from '@/components/ui/DedsecBrand';

export default function WorkspacePage() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<UserPublicProfile | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState<boolean>(false);
  const [allowRegistration, setAllowRegistration] = useState<boolean>(true);
  const [broadcastBanner, setBroadcastBanner] = useState<{
    text: string;
    type: 'info' | 'warning' | 'alert';
    active: boolean;
  } | null>(null);

  // Landing Page vs Web App Workspace Mode
  const [pageMode, setPageMode] = useState<'landing' | 'app'>('landing');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('landing') === 'true' || params.get('view') === 'landing') {
        setPageMode('landing');
        localStorage.setItem('dedsec_preferred_view', 'landing');
      } else if (params.get('app') === 'true' || params.get('view') === 'app') {
        setPageMode('app');
        localStorage.setItem('dedsec_preferred_view', 'app');
      } else {
        const saved = localStorage.getItem('dedsec_preferred_view');
        if (saved === 'app') {
          setPageMode('app');
        } else {
          setPageMode('landing');
        }
      }
    }
  }, []);

  const handleSwitchToApp = () => {
    if (!currentUser) {
      setPageMode('landing');
      return;
    }
    setPageMode('app');
    if (typeof window !== 'undefined') {
      localStorage.setItem('dedsec_preferred_view', 'app');
    }
  };

  const handleSwitchToLanding = () => {
    setPageMode('landing');
    if (typeof window !== 'undefined') {
      localStorage.setItem('dedsec_preferred_view', 'landing');
    }
  };

  // Application State
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>('ws-general');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeConversation, setActiveConversation] = useState<(Conversation & { messages: Message[] }) | null>(null);
  const [activeTaskState, setActiveTaskState] = useState<TaskState | null>(null);
  const [artifacts, setArtifacts] = useState<ArtifactRecord[]>([]);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [isDeveloperTraceOpen, setIsDeveloperTraceOpen] = useState<boolean>(false);

  const [models, setModels] = useState<ModelRecord[]>([]);
  const [activeModelId, setActiveModelId] = useState<string>('dedsec-ai-v1');
  const [systemMode, setSystemMode] = useState<SystemMode>('single');
  const [battleModelAId, setBattleModelAId] = useState<string>('gemini-3.6-flash');
  const [battleModelBId, setBattleModelBId] = useState<string>('codestral-latest');
  const [isLocalOnly, setIsLocalOnly] = useState<boolean>(false);
  const [securityScope, setSecurityScope] = useState<SecurityScopeLevel>('AUTHORIZED_LAB');
  const [ollamaOnline, setOllamaOnline] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<'chat' | 'scheduled'>('chat');
  const [scheduledActiveCount, setScheduledActiveCount] = useState<number>(0);

  // Streaming State
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamingStatus, setStreamingStatus] = useState<string | null>(null);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [hasActiveImages, setHasActiveImages] = useState<boolean>(false);
  const [currentAssistantMessage, setCurrentAssistantMessage] = useState<Message | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Modals & Panels
  const [isModelSelectorOpen, setIsModelSelectorOpen] = useState(false);
  const [isModelsLibraryOpen, setIsModelsLibraryOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isFirstLaunchOpen, setIsFirstLaunchOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHardwareDrawerOpen, setIsHardwareDrawerOpen] = useState(false);
  const [isMemoryLedgerOpen, setIsMemoryLedgerOpen] = useState(false);
  const [isParameterControlsOpen, setIsParameterControlsOpen] = useState(false);
  const [isSkillsModalOpen, setIsSkillsModalOpen] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [isSourcesDrawerOpen, setIsSourcesDrawerOpen] = useState(false);
  const [activeSourcesList, setActiveSourcesList] = useState<SourceItem[]>([]);
  const [activeSourcesQuery, setActiveSourcesQuery] = useState<string>('');
  const [activeSkills, setActiveSkills] = useState<string[]>([]);
  const [isAutoUpdateOpen, setIsAutoUpdateOpen] = useState(false);
  const [isHostingManagerOpen, setIsHostingManagerOpen] = useState(false);
  const [generationParams, setGenerationParams] = useState<GenerationParameters>(() => ({
    ...getAutoTuningForSystemMode('single'),
    tuningMode: 'auto'
  }));

  // Auto-adjust parameters when systemMode changes if in auto tuning mode
  useEffect(() => {
    if (generationParams.tuningMode === 'auto' || !generationParams.tuningMode) {
      const autoPreset = getAutoTuningForSystemMode(systemMode);
      setGenerationParams((prev) => ({
        ...prev,
        ...autoPreset,
        tuningMode: 'auto'
      }));
    }
  }, [systemMode]);

  const chatScrollRef = useRef<HTMLDivElement>(null);

  const refreshModels = async () => {
    try {
      const mRes = await fetch('/api/models');
      const mData = await mRes.json();
      const fetchedModels: ModelRecord[] = mData.models || [];
      setModels(fetchedModels);
      setOllamaOnline(Boolean(mData.ollamaOnline));

      // Auto-fallback to an available model if current activeModel is not ready
      setActiveModelId((curr) => {
        const currentObj = fetchedModels.find((m) => m.id === curr);
        if (!currentObj || !currentObj.isAvailable) {
          const firstAvailable = fetchedModels.find((m) => m.isAvailable);
          return firstAvailable ? firstAvailable.id : 'dedsec-ai-v1';
        }
        return curr;
      });

      // Auto-fallback battle models to truly available chat models
      const validBattleModels = fetchedModels.filter(isUsableBattleModel);
      if (validBattleModels.length >= 2) {
        setBattleModelAId((currA) => {
          const exists = validBattleModels.some((m) => m.id === currA);
          return exists ? currA : validBattleModels[0].id;
        });
        setBattleModelBId((currB) => {
          const exists = validBattleModels.some((m) => m.id === currB && m.id !== validBattleModels[0].id);
          return exists ? currB : (validBattleModels[1]?.id || validBattleModels[0].id);
        });
      }
    } catch {
      // ignore
    }
  };

  const refreshScheduledCount = async () => {
    try {
      const res = await fetch('/api/scheduled');
      const data = await res.json();
      if (typeof data.activeCount === 'number') {
        setScheduledActiveCount(data.activeCount);
      }
    } catch {
      // ignore
    }
  };

  // Restore Theme Appearance, Contrast, and Accent System on Mount
  useEffect(() => {
    try {
      const savedAccent = localStorage.getItem('dedsec_accent') || 'default';
      document.documentElement.setAttribute('data-accent', savedAccent);
      document.body?.setAttribute('data-accent', savedAccent);
      document.documentElement.style.removeProperty('--accent-color');
      document.documentElement.style.removeProperty('--accent-primary');

      const savedAppearance = localStorage.getItem('dedsec_appearance');
      if (savedAppearance) {
        const isDark = savedAppearance === 'dark' || (savedAppearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        if (isDark) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }

      const savedContrast = localStorage.getItem('dedsec_contrast');
      if (savedContrast === 'high') {
        document.documentElement.classList.add('high-contrast');
      } else {
        document.documentElement.classList.remove('high-contrast');
      }

      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }
    } catch {}
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    setCurrentUser(null);
    setActiveConversationId(null);
    setActiveConversation(null);
    setConversations([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('dedsec_preferred_view');
      localStorage.removeItem('dedsec_user');
      localStorage.removeItem('dedsec_token');
    }
    setPageMode('landing');
  };

  const initApp = async () => {
    try {
      // Fetch workspaces
      const wsRes = await fetch('/api/workspaces');
      const wsData = await wsRes.json();
      setWorkspaces(wsData.workspaces || []);

      // Fetch models & Ollama status
      await refreshModels();

      // Also trigger scan of ./models_store
      fetch('/api/models/scan').catch(() => {});

      // Fetch conversations (scoped to current user)
      const cRes = await fetch('/api/conversations');
      const cData = await cRes.json();
      setConversations(cData.conversations || []);

      if (cData.conversations && cData.conversations.length > 0) {
        const firstConv = cData.conversations[0];
        setActiveConversationId(firstConv.id);
        loadConversation(firstConv.id);
      } else {
        setActiveConversationId(null);
        setActiveConversation(null);
      }

      // Check if first launch modal should be shown
      const hasLaunched = localStorage.getItem('dedsec_has_launched');
      if (!hasLaunched) {
        setIsFirstLaunchOpen(true);
        localStorage.setItem('dedsec_has_launched', 'true');
      }

      // Fetch scheduled tasks active count
      refreshScheduledCount();
    } catch (err) {
      console.error('Initialization error:', err);
    }
  };

  // Auth Verification & Initial Data Fetch
  useEffect(() => {
    const checkAuthAndInit = async () => {
      try {
        // 1. Check local session cookie and fallback to stored Bearer token
        const headers: Record<string, string> = {};
        if (typeof window !== 'undefined') {
          const storedToken = localStorage.getItem('dedsec_token');
          if (storedToken) {
            headers['Authorization'] = `Bearer ${storedToken}`;
          }
        }

        const res = await fetch('/api/auth/session', { headers, credentials: 'same-origin' });
        const data = await res.json();
        
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
          // Restore user's preferred view (defaulting to app)
          const savedView = typeof window !== 'undefined' ? localStorage.getItem('dedsec_preferred_view') : null;
          if (savedView === 'landing') {
            setPageMode('landing');
          } else {
            setPageMode('app');
            if (typeof window !== 'undefined') {
              localStorage.setItem('dedsec_preferred_view', 'app');
            }
          }
          await initApp();
        } else {
          // 2. Check if returning from a Supabase Google OAuth redirect
          try {
            const { supabase } = await import('@/lib/supabase');
            const { data: supaSessionData } = await supabase.auth.getSession();
            const supaUser = supaSessionData?.session?.user;

            if (supaUser && supaUser.email) {
              // Bridge Supabase OAuth session to DedSec backend session
              const oauthRes = await fetch('/api/auth/oauth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  email: supaUser.email,
                  name: supaUser.user_metadata?.full_name || supaUser.user_metadata?.name,
                  avatar: supaUser.user_metadata?.avatar_url,
                  providerId: supaUser.id
                })
              });
              const oauthData = await oauthRes.json();
              if (oauthData.success && oauthData.user) {
                if (oauthData.token && typeof window !== 'undefined') {
                  localStorage.setItem('dedsec_token', oauthData.token);
                }
                setCurrentUser(oauthData.user);
                setPageMode('app');
                if (typeof window !== 'undefined') {
                  localStorage.setItem('dedsec_preferred_view', 'app');
                }
                await initApp();
                return;
              }
            }
          } catch (supaErr) {
            console.warn('OAuth session sync notice:', supaErr);
          }

          setCurrentUser(null);
          setPageMode('landing');
          if (typeof window !== 'undefined') {
            localStorage.setItem('dedsec_preferred_view', 'landing');
          }
        }

        if (data.featureFlags?.allowPublicRegistration !== undefined) {
          setAllowRegistration(data.featureFlags.allowPublicRegistration);
        }
        if (data.featureFlags?.broadcastAnnouncement) {
          setBroadcastBanner(data.featureFlags.broadcastAnnouncement);
        }
      } catch (err) {
        console.error('Session check failed:', err);
        // Don't log out if we have a stored token — network or serverless transient error
        const hasStoredToken = typeof window !== 'undefined' && localStorage.getItem('dedsec_token');
        if (!hasStoredToken) {
          setPageMode('landing');
        }
      } finally {
        setIsAuthChecking(false);
      }
    };

    checkAuthAndInit();

    const scheduledInterval = setInterval(() => {
      refreshScheduledCount();
    }, 30000);

    return () => clearInterval(scheduledInterval);
  }, []);

  // Keyboard Shortcuts (Ctrl+K, Ctrl+N)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        handleNewConversation();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [activeWorkspaceId]);

  // Scroll to bottom of chat with user-scroll detection (prevents sticky scroll when reading earlier messages)
  const isAutoScrollPinnedRef = useRef<boolean>(true);
  const [showScrollToBottom, setShowScrollToBottom] = useState<boolean>(false);

  const handleChatScroll = () => {
    if (!chatScrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatScrollRef.current;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    const isAtBottom = distanceFromBottom < 80;
    isAutoScrollPinnedRef.current = isAtBottom;
    setShowScrollToBottom(!isAtBottom);
  };

  const scrollToBottom = (force = false) => {
    if (chatScrollRef.current && (isAutoScrollPinnedRef.current || force)) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentAssistantMessage]);

  useEffect(() => {
    if (chatScrollRef.current) {
      isAutoScrollPinnedRef.current = true;
      setShowScrollToBottom(false);
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [activeConversation?.messages]);

  const loadConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`);
      if (!res.ok) {
        // Conversation doesn't exist (404) or user is unauthorized (403)
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (activeConversationId === id) {
          setActiveConversationId(null);
          setActiveConversation(null);
        }
        return;
      }
      const data = await res.json();
      if (data.conversation) {
        setActiveConversation(data.conversation);
        setActiveTaskState(data.taskState || null);
        setArtifacts(data.artifacts || []);
        setRuns(data.runs || []);
        if (data.conversation.systemMode) {
          setSystemMode(data.conversation.systemMode);
        }
        if (data.conversation.activeModelId) {
          const targetId = data.conversation.activeModelId;
          setModels((currentModels) => {
            const found = currentModels.find((m) => m.id === targetId);
            // Don't trap users in weak 2B models if opened from history
            if (found && found.isAvailable && !/\b(2b|1\.5b|1b|0\.5b)\b/i.test(targetId)) {
              setActiveModelId(targetId);
            } else if (targetId === 'auto-agent' || targetId === 'auto') {
              setActiveModelId('auto-agent');
            }
            return currentModels;
          });
        }

        // Sync battle models if conversation had battle mode or battle messages
        if (data.conversation.battleModelAId) {
          setBattleModelAId(data.conversation.battleModelAId);
        }
        if (data.conversation.battleModelBId) {
          setBattleModelBId(data.conversation.battleModelBId);
        }
        const battleMsg = (data.conversation.messages || []).find(
          (m: Message) => m.battle || m.content?.includes(':::battle') || m.content?.includes('<<<assistant_a')
        );
        if (battleMsg) {
          const norm = (battleMsg.content || '').replace(/\r\n/g, '\n');
          const matchA = norm.match(/<<<assistant_a(?:\s+title=["']?([^"'>\n]*)["']?)?>>>/i)
            || norm.match(/model_a=["']?([^"'\n]+)["']?/i);
          const matchB = norm.match(/<<<assistant_b(?:\s+title=["']?([^"'>\n]*)["']?)?>>>/i)
            || norm.match(/model_b=["']?([^"'\n]+)["']?/i);
          const titleA = battleMsg.battle?.modelA?.modelName || matchA?.[1];
          const titleB = battleMsg.battle?.modelB?.modelName || matchB?.[1];

          setModels((currentModels) => {
            if (titleA) {
              const foundA = currentModels.find(
                (m) =>
                  m.displayName?.toLowerCase() === titleA.toLowerCase() ||
                  m.name?.toLowerCase() === titleA.toLowerCase() ||
                  m.id.toLowerCase() === titleA.toLowerCase()
              );
              setBattleModelAId(foundA ? foundA.id : titleA);
            }
            if (titleB) {
              const foundB = currentModels.find(
                (m) =>
                  m.displayName?.toLowerCase() === titleB.toLowerCase() ||
                  m.name?.toLowerCase() === titleB.toLowerCase() ||
                  m.id.toLowerCase() === titleB.toLowerCase()
              );
              setBattleModelBId(foundB ? foundB.id : titleB);
            }
            return currentModels;
          });
        }
      }
    } catch (err) {
      console.error('Error loading conversation:', err);
    }
  };

  const handleSelectConversation = (id: string) => {
    if (isStreaming) return;
    setActiveView('chat');
    setActiveConversationId(id);
    loadConversation(id);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const handleNewConversation = async () => {
    if (isStreaming) return;
    setActiveView('chat');
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          activeModelId
        })
      });
      const data = await res.json();
      if (data.conversation) {
        setConversations((prev) => [data.conversation, ...prev]);
        setActiveConversationId(data.conversation.id);
        setActiveConversation({ ...data.conversation, messages: [] });
        setActiveTaskState(null);
        setArtifacts([]);
        setRuns([]);
      }
    } catch (err) {
      console.error('Error creating conversation:', err);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        // If the deleted conversation was the active one, switch to the next available
        if (activeConversationId === id) {
          if (remaining.length > 0) {
            setActiveConversationId(remaining[0].id);
            loadConversation(remaining[0].id);
          } else {
            setActiveConversationId(null);
            setActiveConversation(null);
            setActiveTaskState(null);
            setArtifacts([]);
            setRuns([]);
          }
        }
        return remaining;
      });
    } catch (err) {
      console.error('Error deleting conversation:', err);
    }
  };

  const handleTogglePin = async (id: string, pinned: boolean) => {
    try {
      await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned })
      });
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, pinned } : c))
      );
    } catch (err) {
      console.error('Error pinning conversation:', err);
    }
  };

  // Send Message & Stream Response
  const handleSendMessage = async (
    text: string,
    options?: {
      webSearch?: boolean;
      tools?: boolean;
      thinkMode?: boolean;
      researchMode?: boolean;
      scope?: SecurityScopeLevel;
      attachments?: Array<{ previewUrl?: string; base64?: string; name: string }>;
      skills?: string[];
      plugins?: string[];
    }
  ) => {
    if (!text.trim() || isStreaming) return;

    let convId = activeConversationId;
    if (!convId) {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          activeModelId,
          title: text.slice(0, 36)
        })
      });
      const data = await res.json();
      convId = data.conversation.id;
      setActiveConversationId(convId);
      setConversations((prev) => [data.conversation, ...prev]);
    }

    const imageAttachments = options?.attachments
      ?.map((a) => a.base64 || a.previewUrl)
      .filter(Boolean) as string[] | undefined;

    const userMessage: Message = {
      id: `msg-user-${Date.now()}`,
      conversationId: convId!,
      role: 'user',
      content: text,
      images: imageAttachments,
      createdAt: new Date().toISOString()
    };

    // Optimistically update UI
    setActiveConversation((prev) => {
      const existing = prev ? prev.messages : [];
      return {
        ...(prev || {
          id: convId!,
          title: text.slice(0, 36),
          workspaceId: activeWorkspaceId,
          pinned: false,
          favorite: false,
          archived: false,
          activeModelId,
          activeProviderId: 'prov-ollama',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }),
        messages: [...existing, userMessage]
      };
    });

    const hasImages = Boolean(imageAttachments && imageAttachments.length > 0);
    setHasActiveImages(hasImages);

    setIsStreaming(true);
    setElapsedTime(0);
    if (hasImages) {
      setStreamingStatus('Analyzing image with multimodal vision projector (evaluating visual tokens)...');
    } else if (options?.thinkMode) {
      setStreamingStatus('Deep reasoning & structural thinking in progress...');
    } else {
      setStreamingStatus('Connecting to model & evaluating neural tokens...');
    }

    const startTs = Date.now();
    const timerInterval = setInterval(() => {
      setElapsedTime(parseFloat(((Date.now() - startTs) / 1000).toFixed(1)));
    }, 100);

    const currentModelObj = models.find((m) => m.id === activeModelId);
    const tempAssistantMessage: Message = {
      id: `msg-asst-${Date.now()}`,
      conversationId: convId!,
      role: 'assistant',
      content: '',
      modelUsed: currentModelObj ? currentModelObj.displayName : activeModelId,
      providerUsed: currentModelObj?.providerName,
      createdAt: new Date().toISOString()
    };
    setCurrentAssistantMessage(tempAssistantMessage);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const allMessages = [
        ...(activeConversation?.messages || []),
        userMessage
      ].map((m) => ({
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content,
        images: m.images,
        modelUsed: m.modelUsed,
        providerUsed: m.providerUsed,
        toolCalls: m.toolCalls,
        toolResults: m.toolResults
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          conversationId: convId,
          messages: allMessages,
          images: imageAttachments,
          modelId: activeModelId,
          systemMode,
          battleModelAId,
          battleModelBId,
          higherIntelligence: typeof window !== 'undefined' ? localStorage.getItem('dedsec_higher_intelligence') !== 'false' : true,
          isLocalOnly,
          temperature: generationParams.temperature,
          topP: generationParams.topP,
          topK: generationParams.topK,
          repeatPenalty: generationParams.repeatPenalty,
          contextLimit: generationParams.contextLimit,
          systemPromptPreset: generationParams.systemPromptPreset,
          tuningMode: generationParams.tuningMode,
          securityScope: {
            level: options?.scope || securityScope,
            target: 'localhost / CTF Range'
          },
          toolsEnabled: systemMode === 'agent'
            ? ['workspace_files', 'code_analysis', 'terminal_runner', 'code_sandbox', 'web_search', 'git_explorer', 'memory_recall']
            : (options?.webSearch
              ? ['web_search', ...(options?.tools ? ['code_sandbox'] : [])]
              : (options?.tools ? ['code_sandbox'] : [])),
          webSearch: Boolean(options?.webSearch),
          thinkMode: options?.thinkMode,
          researchMode: options?.researchMode,
          skills: options?.skills,
          plugins: options?.plugins
        })
      });

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          if (!evt.trim()) continue;
          const lines = evt.split('\n');
          let eventType = '';
          let dataStr = '';

          for (const l of lines) {
            if (l.startsWith('event:')) eventType = l.replace('event:', '').trim();
            else if (l.startsWith('data:')) dataStr = l.replace('data:', '').trim();
          }

          if (dataStr) {
            try {
              const data = JSON.parse(dataStr);
              if (eventType === 'status') {
                setStreamingStatus(data.detail || data.state);
              } else if (eventType === 'task_update') {
                setActiveTaskState(data);
              } else if (eventType === 'artifact') {
                setArtifacts((prev) => [data, ...prev.filter((a) => a.id !== data.id)]);
              } else if (eventType === 'tool_start') {
                setStreamingStatus(`Executing tool: ${data.toolName}...`);
                setCurrentAssistantMessage((prev) =>
                  prev
                    ? {
                        ...prev,
                        toolCalls: [
                          ...(prev.toolCalls || []).filter((tc) => tc.id !== data.toolCallId),
                          { id: data.toolCallId, tool: data.toolName, args: data.input }
                        ]
                      }
                    : prev
                );
              } else if (eventType === 'reasoning') {
                setCurrentAssistantMessage((prev) =>
                  prev ? { ...prev, reasoning: (prev.reasoning || '') + data.text } : prev
                );
              } else if (eventType === 'thinking_step') {
                setCurrentAssistantMessage((prev) =>
                  prev
                    ? {
                        ...prev,
                        thinkingSummary: data.summary || prev.thinkingSummary,
                        thinkingSteps: data.step ? [...(prev.thinkingSteps || []), data.step] : prev.thinkingSteps
                      }
                    : prev
                );
              } else if (eventType === 'search_sources') {
                setCurrentAssistantMessage((prev) =>
                  prev
                    ? {
                        ...prev,
                        sources: data.sources || prev.sources,
                        searchQuery: data.query || prev.searchQuery,
                        followUps: data.followUps || prev.followUps
                      }
                    : prev
                );
              } else if (eventType === 'delta') {
                setCurrentAssistantMessage((prev) =>
                  prev ? { ...prev, content: (prev.content || '') + data.text } : prev
                );
              } else if (eventType === 'skills_active') {
                setCurrentAssistantMessage((prev) =>
                  prev ? { ...prev, skillsUsed: data.skills, toolsUsed: data.tools } : prev
                );
              } else if (eventType === 'model_issue') {
                setCurrentAssistantMessage((prev) =>
                  prev ? { ...prev, modelIssue: data } : prev
                );
              } else if (eventType === 'battle_a_delta') {
                setCurrentAssistantMessage((prev) => {
                  if (!prev) return prev;
                  const prevBattle = prev.battle || {
                    modelA: { modelId: battleModelAId || '', modelName: data.modelName || 'Assistant A', content: '' },
                    modelB: { modelId: battleModelBId || '', modelName: 'Assistant B', content: '' }
                  };
                  return {
                    ...prev,
                    battle: {
                      ...prevBattle,
                      modelA: {
                        ...prevBattle.modelA,
                        modelName: data.modelName || prevBattle.modelA.modelName,
                        content: (prevBattle.modelA.content || '') + (data.text || ''),
                        isStreaming: true
                      }
                    }
                  };
                });
              } else if (eventType === 'battle_b_delta') {
                setCurrentAssistantMessage((prev) => {
                  if (!prev) return prev;
                  const prevBattle = prev.battle || {
                    modelA: { modelId: battleModelAId || '', modelName: 'Assistant A', content: '' },
                    modelB: { modelId: battleModelBId || '', modelName: data.modelName || 'Assistant B', content: '' }
                  };
                  return {
                    ...prev,
                    battle: {
                      ...prevBattle,
                      modelB: {
                        ...prevBattle.modelB,
                        modelName: data.modelName || prevBattle.modelB.modelName,
                        content: (prevBattle.modelB.content || '') + (data.text || ''),
                        isStreaming: true
                      }
                    }
                  };
                });
              } else if (eventType === 'battle_a_done') {
                setCurrentAssistantMessage((prev) => {
                  if (!prev || !prev.battle) return prev;
                  return {
                    ...prev,
                    battle: {
                      ...prev.battle,
                      modelA: {
                        ...prev.battle.modelA,
                        latencyMs: data.latencyMs,
                        tokensPerSec: data.tokensPerSec,
                        isStreaming: false
                      }
                    }
                  };
                });
              } else if (eventType === 'battle_b_done') {
                setCurrentAssistantMessage((prev) => {
                  if (!prev || !prev.battle) return prev;
                  return {
                    ...prev,
                    battle: {
                      ...prev.battle,
                      modelB: {
                        ...prev.battle.modelB,
                        latencyMs: data.latencyMs,
                        tokensPerSec: data.tokensPerSec,
                        isStreaming: false
                      }
                    }
                  };
                });
              } else if (eventType === 'ensemble_subtask') {
                setCurrentAssistantMessage((prev) => {
                  if (!prev) return prev;
                  const existingSubTasks = prev.ensemble?.subTasks ? [...prev.ensemble.subTasks] : [];
                  const idx = typeof data.index === 'number' ? data.index : existingSubTasks.length;
                  const existingTask = existingSubTasks[idx] || {
                    title: data.title || `Sub-Task ${idx + 1}`,
                    assignedModel: data.assignedModel || 'Expert Model',
                    specialty: 'Expert Analysis',
                    output: ''
                  };
                  if (data.delta) {
                    existingTask.output = (existingTask.output || '') + data.delta;
                  }
                  existingSubTasks[idx] = existingTask;
                  return {
                    ...prev,
                    ensemble: {
                      subTasks: existingSubTasks,
                      synthesisModel: prev.ensemble?.synthesisModel || data.assignedModel || 'Ensemble Synthesis'
                    }
                  };
                });
              } else if (eventType === 'tool_call') {
                setCurrentAssistantMessage((prev) =>
                  prev
                    ? {
                        ...prev,
                        toolCalls: [...(prev.toolCalls || []), data]
                      }
                    : prev
                );
              } else if (eventType === 'tool_result') {
                setCurrentAssistantMessage((prev) =>
                  prev
                    ? {
                        ...prev,
                        toolResults: [...(prev.toolResults || []), data]
                      }
                    : prev
                );
              } else if (eventType === 'usage') {
                setCurrentAssistantMessage((prev) =>
                  prev
                    ? {
                        ...prev,
                        inputTokens: data.inputTokens,
                        outputTokens: data.outputTokens,
                        latencyMs: data.latencyMs,
                        tokensPerSec: data.tokensPerSec
                      }
                    : prev
                );
              } else if (eventType === 'error') {
                setCurrentAssistantMessage((prev) =>
                  prev
                    ? {
                        ...prev,
                        content: (prev.content ? prev.content + '\n\n' : '') + (data.message || 'Inference error.')
                      }
                    : prev
                );
              } else if (eventType === 'done') {
                setCurrentAssistantMessage((prev) =>
                  prev
                    ? {
                        ...prev,
                        modelUsed: data.modelDisplayName || prev.modelUsed,
                        providerUsed: data.providerName || prev.providerUsed
                      }
                    : prev
                );
                if (data.runId && convId) {
                  fetch(`/api/conversations/${convId}`)
                    .then((r) => r.json())
                    .then((d) => {
                      if (d.runs) setRuns(d.runs);
                      if (d.artifacts) setArtifacts(d.artifacts);
                      if (d.taskState) setActiveTaskState(d.taskState);
                    })
                    .catch(() => {});
                }
              }
            } catch {
              // ignore partial event
            }
          }
        }
      }
    } catch (err: unknown) {
      if ((err as Error).name !== 'AbortError') {
        console.error('Streaming error:', err);
      }
    } finally {
      setIsStreaming(false);
      setStreamingStatus(null);
      abortControllerRef.current = null;

      // Ensure completed assistant message is safely preserved in current activeConversation state
      setCurrentAssistantMessage((currentAsst) => {
        if (currentAsst && currentAsst.content) {
          setActiveConversation((prev) => {
            if (!prev) return prev;
            const alreadyHasMsg = prev.messages.some((m) => m.id === currentAsst.id);
            if (!alreadyHasMsg) {
              return {
                ...prev,
                messages: [...prev.messages, currentAsst]
              };
            }
            return prev;
          });
        }
        return null;
      });

      if (convId) {
        loadConversation(convId);
      }
    }
  };

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleOpenScheduledTaskInChat = async (taskTitle: string, result: string) => {
    setActiveView('chat');
    if (isStreaming) return;
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          activeModelId
        })
      });
      const data = await res.json();
      if (data.conversation) {
        setConversations((prev) => [data.conversation, ...prev]);
        setActiveConversationId(data.conversation.id);
        setActiveConversation({ ...data.conversation, messages: [] });
        setTimeout(() => {
          handleSendMessage(
            `Here is the latest autonomous scheduled intelligence report for **${taskTitle}**:\n\n${result}\n\nCan you review these findings and summarize key insights, risks, and next steps?`
          );
        }, 150);
      }
    } catch (err) {
      console.error('Error opening scheduled task in chat:', err);
    }
  };

  const activeModelObj = models.find((m) => m.id === activeModelId);
  const activeModelDisplayName =
    activeModelId === 'auto-agent'
      ? '⚡ Auto (Intelligent Routing)'
      : activeModelObj
      ? `${activeModelObj.providerName ? `${activeModelObj.providerName} • ` : ''}${activeModelObj.displayName}`
      : activeModelId;

  // Calculate tokens used in current conversation
  const contextUsedTokens = (activeConversation?.messages || []).reduce(
    (acc, m) => acc + (m.inputTokens || 0) + (m.outputTokens || 0) + Math.ceil(m.content.length / 3.8),
    0
  );
  const contextLimit = activeModelObj?.contextLength || 32768;

  // 1. Home Landing Page (Header, Features, About, Download Hub, Sign In)
  if (pageMode === 'landing' || !currentUser) {
    return (
      <LandingPage
        onEnterApp={handleSwitchToApp}
        currentUser={currentUser}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          initApp();
          handleSwitchToApp();
        }}
      />
    );
  }

  // 2. Session verification loading state for Workspace App
  if (isAuthChecking) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07090e] text-white select-none">
        <DedsecBrand size="lg" subtitle="SECURITY RUNTIME" />
        <div className="mt-4 flex items-center gap-2 text-xs font-mono text-cyan-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Verifying encrypted session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white dark:bg-[#121212] text-[#0d0d0d] dark:text-[#ececec] font-sans">
      {/* 1. Left Sidebar (Collapsible ChatGPT Style) */}
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
        onTogglePinConversation={handleTogglePin}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        onSelectWorkspace={setActiveWorkspaceId}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHardwareDrawer={() => setIsHardwareDrawerOpen(true)}
        onOpenModelsLibrary={() => setIsModelsLibraryOpen(true)}
        activeView={activeView}
        onSelectView={(v) => {
          setActiveView(v);
          if (v === 'scheduled') {
            refreshScheduledCount();
          }
        }}
        scheduledActiveCount={scheduledActiveCount}
        ollamaOnline={ollamaOnline}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentUser={currentUser}
        onOpenAdminDashboard={() => setIsAdminDashboardOpen(true)}
        onLogout={handleLogout}
        onGoToLanding={handleSwitchToLanding}
      />

      {/* 2. Main Content Canvas */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-white dark:bg-[#121212]">
        {/* Top Navigation Bar */}
        <TopBar
          systemMode={systemMode}
          onChangeSystemMode={setSystemMode}
          models={models}
          battleModelAId={battleModelAId}
          battleModelBId={battleModelBId}
          onSelectBattleModelA={setBattleModelAId}
          onSelectBattleModelB={setBattleModelBId}
          activeModelDisplayName={activeModelDisplayName}
          onOpenModelSelector={() => setIsModelSelectorOpen(true)}
          isLocalOnly={isLocalOnly}
          onToggleLocalOnly={() => setIsLocalOnly(!isLocalOnly)}
          securityScope={securityScope}
          contextUsedTokens={contextUsedTokens}
          contextLimit={contextLimit}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenHardwareDrawer={() => setIsHardwareDrawerOpen(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenMemoryLedger={() => setIsMemoryLedgerOpen(true)}
          onOpenParameterControls={() => setIsParameterControlsOpen(true)}
          onNewConversation={handleNewConversation}
          onOpenModelsLibrary={() => setIsModelsLibraryOpen(true)}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          ollamaOnline={ollamaOnline}
          currentUser={currentUser}
          onOpenAdminDashboard={() => setIsAdminDashboardOpen(true)}
          onOpenHostingManager={() => setIsHostingManagerOpen(true)}
          onLogout={handleLogout}
          onGoToLanding={handleSwitchToLanding}
          onOpenUpdates={() => setIsAutoUpdateOpen(true)}
        />

        {/* Global Admin Broadcast Banner if Active */}
        {broadcastBanner && broadcastBanner.active && broadcastBanner.text && (
          <div
            className={`w-full px-4 py-2 text-xs font-mono flex items-center justify-between transition-all border-b z-30 shrink-0 ${
              broadcastBanner.type === 'alert'
                ? 'bg-rose-950/80 border-rose-800 text-rose-200'
                : broadcastBanner.type === 'warning'
                ? 'bg-amber-950/80 border-amber-800 text-amber-200'
                : 'bg-emerald-950/80 border-emerald-800 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2 max-w-4xl mx-auto w-full">
              <Megaphone className="w-3.5 h-3.5 shrink-0 animate-pulse text-amber-400" />
              <span className="font-semibold uppercase text-[10px] tracking-wider px-1.5 py-0.5 rounded bg-black/40">
                {broadcastBanner.type}
              </span>
              <span className="truncate">{broadcastBanner.text}</span>
            </div>
            <button
              onClick={() => setBroadcastBanner((b) => (b ? { ...b, active: false } : null))}
              className="text-neutral-400 hover:text-white p-1 rounded hover:bg-white/10"
              title="Dismiss announcement"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeView === 'scheduled' ? (
          <div className="flex-1 overflow-hidden">
            <ScheduledView
              onBackToChat={() => setActiveView('chat')}
              onOpenTaskInChat={handleOpenScheduledTaskInChat}
              activeModelId={activeModelId}
              models={models}
            />
          </div>
        ) : (
          <>
            {/* Real-time Agent Task State & Execution Roadmap HUD */}
            <AgentTaskHUD
              taskState={activeTaskState}
              activeModelDisplayName={activeModelDisplayName}
              artifacts={artifacts}
              latestRun={runs[0]}
              onOpenDeveloperTrace={() => setIsDeveloperTraceOpen(true)}
            />

            {/* Center Conversation Stream Area */}
            <div
              ref={chatScrollRef}
              onScroll={handleChatScroll}
              className="flex-1 overflow-y-auto px-4 py-2 space-y-4 bg-white dark:bg-[#121212] relative"
            >
              {/* Empty Zero-State Screen (Clean ChatGPT Style) */}
              {(!activeConversation || activeConversation.messages.length === 0) && (
                <div className="h-full min-h-[440px] flex flex-col items-center justify-center p-6 text-center max-w-2xl mx-auto space-y-8 select-none">
                  <div className="flex flex-col items-center space-y-3">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-neutral-200 dark:border-neutral-700/80 bg-black flex items-center justify-center shadow-lg relative group">
                      <video
                        src="/logo.mp4"
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover pointer-events-none"
                      />
                      <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl pointer-events-none" />
                    </div>
                    <div className="pt-1">
                      <DedsecBrand size="md" />
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900 dark:text-white tracking-tight">
                      What can I help with today?
                    </h1>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-md">
                      Local-first intelligence. Ask questions, analyze code, inspect models, or brainstorm architectures.
                    </p>
                  </div>

                  {/* Quick Starter Prompts */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
                    <button
                      onClick={() =>
                        handleSendMessage('Hello Dedsec! What capabilities do you provide and which local models are currently ready?')
                      }
                      className="p-4 rounded-2xl bg-white dark:bg-[#1a1a1a] hover:bg-neutral-50 dark:hover:bg-[#222222] border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all text-sm cursor-pointer group flex flex-col justify-between shadow-sm"
                    >
                      <div className="font-medium text-neutral-900 group-hover:text-black dark:text-neutral-100 dark:group-hover:text-white mb-1">
                        Say hello & inspect capabilities
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Learn about active local engines, offline privacy, and system scopes.
                      </p>
                    </button>

                    <button
                      onClick={() =>
                        handleSendMessage('Write a clean Python script using asyncio and httpx to fetch and parse data concurrently.')
                      }
                      className="p-4 rounded-2xl bg-white dark:bg-[#1a1a1a] hover:bg-neutral-50 dark:hover:bg-[#222222] border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all text-sm cursor-pointer group flex flex-col justify-between shadow-sm"
                    >
                      <div className="font-medium text-neutral-900 group-hover:text-black dark:text-neutral-100 dark:group-hover:text-white mb-1">
                        Write clean Python code
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Generate idiomatic Python code with type hints and error handling.
                      </p>
                    </button>

                    <button
                      onClick={() =>
                        handleSendMessage('Explain how local GGUF models are executed via llamafile with zero telemetry.')
                      }
                      className="p-4 rounded-2xl bg-white dark:bg-[#1a1a1a] hover:bg-neutral-50 dark:hover:bg-[#222222] border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all text-sm cursor-pointer group flex flex-col justify-between shadow-sm"
                    >
                      <div className="font-medium text-neutral-900 group-hover:text-black dark:text-neutral-100 dark:group-hover:text-white mb-1">
                        Local GGUF execution
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        How llamafile runs high-performance inference directly on Windows CPU/GPU.
                      </p>
                    </button>

                    <button
                      onClick={() =>
                        handleSendMessage('Perform a secure architectural review for our backend API and database schemas.')
                      }
                      className="p-4 rounded-2xl bg-white dark:bg-[#1a1a1a] hover:bg-neutral-50 dark:hover:bg-[#222222] border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all text-sm cursor-pointer group flex flex-col justify-between shadow-sm"
                    >
                      <div className="font-medium text-neutral-900 group-hover:text-black dark:text-neutral-100 dark:group-hover:text-white mb-1">
                        System architecture review
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Audit design patterns, identify bottlenecks, and enforce defense-in-depth.
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {/* Render Active Conversation Messages */}
              {activeConversation?.messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onRegenerate={() => handleSendMessage(message.content)}
                  onSelectFollowUp={(q) => handleSendMessage(q, { webSearch: true })}
                  onOpenModelSelector={() => setIsModelSelectorOpen(true)}
                  onViewSources={(sources, q) => {
                    setActiveSourcesList(sources);
                    setActiveSourcesQuery(q || '');
                    setIsSourcesDrawerOpen(true);
                  }}
                />
              ))}

              {/* Render Streaming Message */}
              {currentAssistantMessage && (
                <MessageBubble
                  message={currentAssistantMessage}
                  isStreaming={true}
                  elapsedTime={elapsedTime}
                  streamingStatus={streamingStatus}
                  hasImages={hasActiveImages}
                  onSelectFollowUp={(q) => handleSendMessage(q, { webSearch: true })}
                  onOpenModelSelector={() => setIsModelSelectorOpen(true)}
                  onViewSources={(sources, q) => {
                    setActiveSourcesList(sources);
                    setActiveSourcesQuery(q || '');
                    setIsSourcesDrawerOpen(true);
                  }}
                />
              )}

              {/* Floating Jump to Latest Button if User Scrolled Up */}
              {showScrollToBottom && (
                <button
                  type="button"
                  onClick={() => {
                    isAutoScrollPinnedRef.current = true;
                    scrollToBottom(true);
                    setShowScrollToBottom(false);
                  }}
                  className="fixed bottom-28 right-8 z-30 px-3 py-1.5 rounded-full bg-white/95 dark:bg-[#202020]/95 backdrop-blur-md text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700 shadow-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold animate-in fade-in"
                  title="Scroll to latest response"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Jump to latest</span>
                </button>
              )}

              {/* Active Status Ribbon with Live Stopwatch Timer */}
              {isStreaming && (
                <div className="px-5 py-2.5 bg-neutral-100/90 dark:bg-neutral-900/90 backdrop-blur-sm border border-neutral-200 dark:border-neutral-800 rounded-2xl text-xs flex items-center justify-between text-neutral-800 dark:text-neutral-200 max-w-4xl mx-auto shadow-sm animate-in fade-in">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
                    </span>
                    <span className="truncate font-medium text-neutral-900 dark:text-neutral-100">
                      {streamingStatus || (hasActiveImages ? 'Analyzing image with vision projector...' : 'Evaluating reasoning & neural tokens...')}
                    </span>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 font-bold shrink-0 shadow-2xs">
                      ⏱️ {elapsedTime.toFixed(1)}s
                    </span>
                  </div>
                  <button
                    onClick={handleStopStreaming}
                    className="px-3 py-1 rounded-xl bg-neutral-200 dark:bg-neutral-800 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 text-neutral-700 dark:text-neutral-300 transition-colors text-[11px] font-semibold shrink-0 cursor-pointer"
                  >
                    Cancel Generation
                  </button>
                </div>
              )}
            </div>

            {/* 3. Bottom Floating Composer */}
            <Composer
              onSend={handleSendMessage}
              onStop={handleStopStreaming}
              isStreaming={isStreaming}
              securityScope={securityScope}
              onScopeChange={setSecurityScope}
              supportsVision={activeModelObj ? Boolean(activeModelObj.supportsVision) : true}
              activeModelName={activeModelId}
              activeModelDisplayName={activeModelDisplayName}
              onOpenModelSelector={() => setIsModelSelectorOpen(true)}
              onOpenModelsLibrary={() => setIsModelsLibraryOpen(true)}
            />
          </>
        )}
      </main>

      {/* Modals & Drawers */}
      <ModelSelectorModal
        isOpen={isModelSelectorOpen}
        onClose={() => setIsModelSelectorOpen(false)}
        models={models}
        activeModelId={activeModelId}
        onSelectModel={setActiveModelId}
        onRefreshModels={refreshModels}
        onOpenModelsLibrary={() => setIsModelsLibraryOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <ModelsLibraryModal
        isOpen={isModelsLibraryOpen}
        onClose={() => setIsModelsLibraryOpen(false)}
        models={models}
        activeModelId={activeModelId}
        onSelectModel={setActiveModelId}
        onRefreshModels={refreshModels}
      />

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNewChat={handleNewConversation}
        onOpenModelSelector={() => setIsModelSelectorOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHardwareDrawer={() => setIsHardwareDrawerOpen(true)}
        onToggleLocalOnly={() => setIsLocalOnly(!isLocalOnly)}
        isLocalOnly={isLocalOnly}
        workspaces={workspaces}
        onSelectWorkspace={setActiveWorkspaceId}
      />

      <FirstLaunchModal
        isOpen={isFirstLaunchOpen}
        onClose={() => setIsFirstLaunchOpen(false)}
        models={models}
        activeModelId={activeModelId}
        onSelectModel={setActiveModelId}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        activeModelId={activeModelId}
        models={models}
        onRefreshModels={refreshModels}
        onModelSelected={(mId) => {
          setActiveModelId(mId);
          refreshModels();
        }}
        onOpenUpdates={() => setIsAutoUpdateOpen(true)}
        onGoToLanding={handleSwitchToLanding}
      />

      <HardwareDrawer
        isOpen={isHardwareDrawerOpen}
        onClose={() => setIsHardwareDrawerOpen(false)}
      />

      <MemoryLedgerDrawer
        isOpen={isMemoryLedgerOpen}
        onClose={() => setIsMemoryLedgerOpen(false)}
        conversationId={activeConversationId || 'conv-default'}
      />

      <ParameterControls
        isOpen={isParameterControlsOpen}
        onClose={() => setIsParameterControlsOpen(false)}
        params={generationParams}
        onChange={setGenerationParams}
        systemMode={systemMode}
        onUnloadModel={() => {
          fetch('/api/models?action=unload', { method: 'POST' }).catch(() => {});
        }}
      />

      {/* Floating Draggable Action Dock (Default: Bottom-Right, Freely Draggable) */}
      <FloatingActionDock
        activeModelName={activeModelId}
        activeModelDisplayName={activeModelDisplayName}
        onOpenModelSelector={() => setIsModelSelectorOpen(true)}
        onOpenSkills={() => setIsSkillsModalOpen(true)}
        onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
        onOpenHardware={() => setIsHardwareDrawerOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Agent Skills Modal */}
      <SkillsModal
        isOpen={isSkillsModalOpen}
        onClose={() => setIsSkillsModalOpen(false)}
        selectedSkills={activeSkills}
        onToggleSkill={(id) => {
          setActiveSkills((prev) =>
            prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
          );
        }}
        onClearSkills={() => setActiveSkills([])}
      />

      {/* Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceAssistantOpen}
        onClose={() => setIsVoiceAssistantOpen(false)}
        onSendMessage={handleSendMessage}
        activeModelName={activeModelDisplayName || activeModelId}
      />

      {/* Sources Slide-Over Drawer */}
      <SourcesDrawer
        isOpen={isSourcesDrawerOpen}
        onClose={() => setIsSourcesDrawerOpen(false)}
        sources={activeSourcesList}
        searchQuery={activeSourcesQuery}
      />

      {/* Developer Observability Trace Drawer */}
      <DeveloperTraceDrawer
        isOpen={isDeveloperTraceOpen}
        onClose={() => setIsDeveloperTraceOpen(false)}
        latestRun={runs[0]}
        taskState={activeTaskState}
      />

      {/* DedSec Root Admin Dashboard Modal */}
      {currentUser && (
        <AdminDashboardModal
          isOpen={isAdminDashboardOpen}
          onClose={() => setIsAdminDashboardOpen(false)}
          currentUser={currentUser}
        />
      )}

      {/* Global Auto-Update Manager Modal */}
      <AutoUpdateModal
        isOpen={isAutoUpdateOpen}
        onClose={() => setIsAutoUpdateOpen(false)}
      />

      {/* Cloud & Lightning AI Hosting Manager Modal */}
      <HostingManagerModal
        isOpen={isHostingManagerOpen}
        onClose={() => setIsHostingManagerOpen(false)}
      />
    </div>
  );
}
