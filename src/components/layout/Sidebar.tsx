'use client';

import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  MessageSquare,
  Pin,
  Trash2,
  Download,
  Settings,
  HardDrive,
  Cpu,
  Sparkles,
  ChevronRight,
  FolderOpen,
  Clock,
  Shield,
  LogOut,
  X,
  Globe
} from 'lucide-react';
import { Conversation, Workspace, UserPublicProfile } from '@/lib/types';
import { DedsecBrand } from '../ui/DedsecBrand';

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onTogglePinConversation: (id: string, pinned: boolean) => void;
  workspaces: Workspace[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  onOpenSettings: () => void;
  onOpenHardwareDrawer: () => void;
  onOpenModelsLibrary?: () => void;
  activeView?: 'chat' | 'scheduled';
  onSelectView?: (view: 'chat' | 'scheduled') => void;
  scheduledActiveCount?: number;
  ollamaOnline?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  currentUser?: UserPublicProfile | null;
  onOpenAdminDashboard?: () => void;
  onLogout?: () => void;
  onGoToLanding?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onTogglePinConversation,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onOpenSettings,
  onOpenHardwareDrawer,
  onOpenModelsLibrary,
  activeView = 'chat',
  onSelectView,
  scheduledActiveCount = 0,
  ollamaOnline,
  isOpen = true,
  onClose,
  currentUser,
  onOpenAdminDashboard,
  onLogout,
  onGoToLanding
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredConversations = useMemo(() => {
    return conversations.filter((c) =>
      c.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [conversations, searchQuery]);

  // Group conversations by date (Today, Yesterday, Previous 7 Days, Older)
  const groupedConversations = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterday = today - 86400000;
    const pastWeek = today - 7 * 86400000;

    const pinned: Conversation[] = [];
    const todayList: Conversation[] = [];
    const yesterdayList: Conversation[] = [];
    const weekList: Conversation[] = [];
    const olderList: Conversation[] = [];

    for (const c of filteredConversations) {
      if (c.pinned) {
        pinned.push(c);
        continue;
      }
      const cTime = new Date(c.createdAt || c.updatedAt || Date.now()).getTime();
      if (cTime >= today) {
        todayList.push(c);
      } else if (cTime >= yesterday) {
        yesterdayList.push(c);
      } else if (cTime >= pastWeek) {
        weekList.push(c);
      } else {
        olderList.push(c);
      }
    }

    return { pinned, todayList, yesterdayList, weekList, olderList };
  }, [filteredConversations]);

  const handleExportConv = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    const dataStr = JSON.stringify(conv, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dedsec-${conv.title.replace(/\s+/g, '_')}-${conv.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden animate-in fade-in duration-200"
        />
      )}
      <aside
        className={`${
          isOpen
            ? 'w-72 md:w-64 border-r translate-x-0'
            : 'w-0 border-r-0 -translate-x-full md:translate-x-0 overflow-hidden'
        } fixed md:relative inset-y-0 left-0 z-50 md:z-auto bg-[#f9f9f9] dark:bg-[#181818] border-[#e5e5e5] dark:border-neutral-800 flex flex-col h-full select-none flex-shrink-0 text-neutral-800 dark:text-neutral-200 transition-all duration-300 shadow-2xl md:shadow-none`}
      >
        {/* Top: Header, New Chat, & Models Library */}
        <div className="p-3 pb-2 space-y-2 border-b border-[#e5e5e5] dark:border-neutral-800">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-black flex items-center justify-center shrink-0 shadow-xs">
                <video
                  src="/logo.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover pointer-events-none"
                />
              </div>
              <DedsecBrand size="sm" glitch={true} />
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Ready</span>
              </div>
              {onClose && (
                <button
                  onClick={onClose}
                  className="p-1 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 md:hidden cursor-pointer"
                  title="Close sidebar"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

        {/* New Chat Button (Clean ChatGPT Style) */}
        <button
          id="btn-new-chat"
          onClick={onNewConversation}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-[#222222] hover:bg-[#f0f0f0] dark:hover:bg-[#2a2a2a] hover:border-[var(--accent-primary)] text-neutral-900 dark:text-white border border-[#e5e5e5] dark:border-neutral-700 text-sm font-medium transition-all cursor-pointer shadow-sm group hover:shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <Plus
              className="w-4 h-4 text-neutral-700 dark:text-neutral-300 group-hover:rotate-90 transition-all duration-200"
              style={{ color: 'var(--accent-primary)' }}
            />
            <span>New chat</span>
          </div>
          <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-[10px] text-neutral-500 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700">
            Ctrl+N
          </kbd>
        </button>

        {/* Models Library Button */}
        {onOpenModelsLibrary && (
          <button
            id="btn-open-models-library"
            onClick={onOpenModelsLibrary}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-[#222222] hover:bg-[#f0f0f0] dark:hover:bg-[#2a2a2a] text-neutral-800 dark:text-neutral-200 border border-[#e5e5e5] dark:border-neutral-700 text-xs font-medium transition-all cursor-pointer shadow-sm group"
          >
            <div className="flex items-center gap-2">
              <HardDrive className="w-3.5 h-3.5 text-neutral-700 dark:text-neutral-300" />
              <span>Models Library</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-[10px] text-neutral-600 dark:text-neutral-400 font-semibold border border-neutral-200 dark:border-neutral-700">
              GGUF & HF
            </span>
          </button>
        )}

        {/* Scheduled Tasks & Monitors Button (Matching Image 1 & 2) */}
        <button
          id="btn-open-scheduled"
          onClick={() => onSelectView?.('scheduled')}
          style={
            activeView === 'scheduled'
              ? {
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-soft-border)',
                  color: 'var(--accent-primary)'
                }
              : undefined
          }
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer shadow-sm group ${
            activeView === 'scheduled'
              ? 'font-semibold'
              : 'bg-white dark:bg-[#222222] hover:bg-[#f0f0f0] dark:hover:bg-[#2a2a2a] text-neutral-800 dark:text-neutral-200 border-[#e5e5e5] dark:border-neutral-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <Clock
              className="w-3.5 h-3.5"
              style={activeView === 'scheduled' ? { color: 'var(--accent-primary)' } : undefined}
            />
            <span>Scheduled</span>
          </div>
          <span
            style={
              activeView === 'scheduled'
                ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-btn-text)' }
                : undefined
            }
            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
              activeView === 'scheduled'
                ? 'border-transparent'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700'
            }`}
          >
            {scheduledActiveCount !== undefined && scheduledActiveCount > 0
              ? `${scheduledActiveCount} active`
              : 'Active'}
          </span>
        </button>

        {/* Search Chats Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            className="w-full bg-white dark:bg-[#222222] border border-[#e5e5e5] dark:border-neutral-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-neutral-800 dark:text-neutral-200 placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-neutral-400 transition-colors shadow-sm"
          />
        </div>
      </div>

      {/* Conversations List Grouped by Date */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {/* Pinned Section */}
        {groupedConversations.pinned.length > 0 && (
          <div className="space-y-1">
            <div className="px-2 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
              <Pin className="w-3 h-3 text-neutral-500 fill-neutral-400" />
              <span>Pinned</span>
            </div>
            {groupedConversations.pinned.map((c) => renderConvItem(c))}
          </div>
        )}

        {/* Today Section */}
        {groupedConversations.todayList.length > 0 && (
          <div className="space-y-1">
            <div className="px-2 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
              Today
            </div>
            {groupedConversations.todayList.map((c) => renderConvItem(c))}
          </div>
        )}

        {/* Yesterday Section */}
        {groupedConversations.yesterdayList.length > 0 && (
          <div className="space-y-1">
            <div className="px-2 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
              Yesterday
            </div>
            {groupedConversations.yesterdayList.map((c) => renderConvItem(c))}
          </div>
        )}

        {/* Previous 7 Days */}
        {groupedConversations.weekList.length > 0 && (
          <div className="space-y-1">
            <div className="px-2 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
              Previous 7 Days
            </div>
            {groupedConversations.weekList.map((c) => renderConvItem(c))}
          </div>
        )}

        {/* Older Section */}
        {groupedConversations.olderList.length > 0 && (
          <div className="space-y-1">
            <div className="px-2 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
              Older
            </div>
            {groupedConversations.olderList.map((c) => renderConvItem(c))}
          </div>
        )}

        {conversations.length === 0 && (
          <div className="p-4 text-center text-xs text-neutral-400 dark:text-neutral-500 font-sans">
            No chats yet. Start a new session above.
          </div>
        )}
      </div>

      {/* Bottom Profile & Settings Bar */}
      <div className="p-2 border-t border-[#e5e5e5] dark:border-neutral-800 bg-[#f9f9f9] dark:bg-[#181818] space-y-1">
        {onOpenModelsLibrary && (
          <button
            id="btn-sidebar-models-library"
            onClick={onOpenModelsLibrary}
            className="w-full flex items-center justify-between p-2 rounded-xl text-neutral-700 dark:text-neutral-300 hover:bg-[#ececec] dark:hover:bg-[#222222] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer text-left group text-xs font-medium"
          >
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-4 h-4 text-neutral-600 dark:text-neutral-400 group-hover:text-black dark:group-hover:text-white" />
              <span>Models Library & Store</span>
            </div>
            <span className="text-[10px] font-semibold bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 px-1.5 py-0.5 rounded-full">
              Hugging Face
            </span>
          </button>
        )}

        {/* User Account Card */}
        <div className="w-full flex items-center justify-between p-2 rounded-xl bg-neutral-100/60 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-white/5 transition-colors text-left group">
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer text-left overflow-hidden"
            title="Open Settings"
          >
            <div className="w-7 h-7 rounded-full bg-cyan-100 dark:bg-cyan-950 border border-cyan-500/40 text-cyan-800 dark:text-cyan-300 flex items-center justify-center font-bold text-xs flex-shrink-0">
              {currentUser?.name ? currentUser.name[0].toUpperCase() : currentUser?.email ? currentUser.email[0].toUpperCase() : 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate">
                  {currentUser?.name || currentUser?.email?.split('@')[0] || 'Operator'}
                </span>
                {currentUser?.role === 'admin' && (
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/40 shrink-0">
                    ADMIN
                  </span>
                )}
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate font-mono">
                {currentUser?.email || 'Local-First'}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0 ml-1">
            {currentUser?.role === 'admin' && onOpenAdminDashboard && (
              <button
                onClick={onOpenAdminDashboard}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors cursor-pointer"
                title="Admin Control Center"
              >
                <Shield className="w-3.5 h-3.5" />
              </button>
            )}

            {onGoToLanding && (
              <button
                onClick={onGoToLanding}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-800 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60 transition-colors cursor-pointer"
                title="Landing Page & Downloads"
              >
                <Globe className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={onOpenSettings}
              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-800 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60 transition-colors cursor-pointer"
              title="Settings"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>

            {onLogout && (
              <button
                onClick={onLogout}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                title="Log Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
    </>
  );

  function renderConvItem(c: Conversation) {
    const isActive = c.id === activeConversationId;
    return (
      <div
        key={c.id}
        onClick={() => onSelectConversation(c.id)}
        style={
          isActive
            ? {
                borderLeft: '3px solid var(--accent-primary)',
                backgroundColor: 'var(--accent-soft)'
              }
            : undefined
        }
        className={`group relative flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
          isActive
            ? 'text-neutral-900 dark:text-white font-semibold shadow-xs'
            : 'text-neutral-600 dark:text-neutral-300 hover:bg-[#f0f0f0] dark:hover:bg-[#222222] hover:text-neutral-900 dark:hover:text-white'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          <MessageSquare
            className="w-3.5 h-3.5 flex-shrink-0"
            style={isActive ? { color: 'var(--accent-primary)' } : { color: '#9ca3af' }}
          />
          <span className="truncate">{c.title}</span>
        </div>

        {/* Hover Action Buttons */}
        <div className="hidden group-hover:flex items-center gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onTogglePinConversation(c.id, !c.pinned);
            }}
            className="p-1 hover:text-neutral-900 dark:hover:text-white text-neutral-400 transition-colors cursor-pointer"
            title={c.pinned ? 'Unpin' : 'Pin'}
          >
            <Pin className={`w-3 h-3 ${c.pinned ? 'fill-black dark:fill-white text-black dark:text-white' : ''}`} />
          </button>

          <button
            onClick={(e) => handleExportConv(c, e)}
            className="p-1 hover:text-neutral-900 dark:hover:text-white text-neutral-400 transition-colors cursor-pointer"
            title="Export JSON"
          >
            <Download className="w-3 h-3" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onDeleteConversation(c.id);
            }}
            className="p-1 hover:text-rose-500 text-neutral-400 transition-colors cursor-pointer"
            title="Delete"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  }
};
