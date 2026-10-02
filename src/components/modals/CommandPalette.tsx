'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Shield,
  Sparkles,
  Cpu,
  Sliders,
  Lock,
  Terminal
} from 'lucide-react';
import { Workspace, ModelRecord } from '@/lib/types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNewChat: () => void;
  onOpenModelSelector: () => void;
  onOpenSettings: () => void;
  onOpenHardwareDrawer: () => void;
  onToggleLocalOnly: () => void;
  isLocalOnly: boolean;
  workspaces: Workspace[];
  onSelectWorkspace: (id: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onNewChat,
  onOpenModelSelector,
  onOpenSettings,
  onOpenHardwareDrawer,
  onToggleLocalOnly,
  isLocalOnly,
  workspaces,
  onSelectWorkspace
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onClose(); // Toggle handled by parent
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const actions = [
    {
      id: 'new-chat',
      title: 'New Session',
      subtitle: 'Create a fresh chat session',
      icon: <Plus className="w-4 h-4 text-cyan-400" />,
      action: () => {
        onNewChat();
        onClose();
      }
    },
    {
      id: 'switch-model',
      title: 'Select Model',
      subtitle: 'Choose between Ollama, llama.cpp, or cloud models',
      icon: <Sparkles className="w-4 h-4 text-amber-400" />,
      action: () => {
        onOpenModelSelector();
        onClose();
      }
    },
    {
      id: 'toggle-local',
      title: isLocalOnly ? 'Switch to Hybrid Mode' : 'Switch to Local-Only Mode',
      subtitle: isLocalOnly ? 'Allow cloud API fallbacks' : 'Restrict inference strictly to local machine',
      icon: <Lock className="w-4 h-4 text-emerald-400" />,
      action: () => {
        onToggleLocalOnly();
        onClose();
      }
    },
    {
      id: 'hardware-telemetry',
      title: 'Hardware & System Telemetry',
      subtitle: 'Inspect CPU, RAM, and GPU VRAM diagnostics',
      icon: <Cpu className="w-4 h-4 text-purple-400" />,
      action: () => {
        onOpenHardwareDrawer();
        onClose();
      }
    },
    {
      id: 'settings',
      title: 'Workstation Settings',
      subtitle: 'Manage providers, API keys, and budgets',
      icon: <Sliders className="w-4 h-4 text-blue-400" />,
      action: () => {
        onOpenSettings();
        onClose();
      }
    }
  ];

  const filteredActions = actions.filter((a) =>
    a.title.toLowerCase().includes(query.toLowerCase()) ||
    a.subtitle.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 dark:bg-black/80 backdrop-blur-sm p-4 select-none font-mono cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-[#0e1014] border border-neutral-200 dark:border-[#272d38] rounded-xl shadow-2xl overflow-hidden cursor-default transition-colors"
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-200 dark:border-[#212630] bg-neutral-50 dark:bg-[#12151b]">
          <Search className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search action..."
            className="w-full bg-transparent text-sm text-neutral-900 dark:text-neutral-200 placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 text-[10px] text-neutral-600 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-700">
            ESC
          </kbd>
        </div>

        {/* Action list */}
        <div className="p-2 max-h-80 overflow-y-auto space-y-1">
          <div className="px-2 py-1 text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
            Actions
          </div>
          {filteredActions.map((action) => (
            <button
              key={action.id}
              onClick={action.action}
              className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-[#161a22] text-left transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="p-1.5 rounded-md bg-neutral-100 dark:bg-[#13151b] border border-neutral-200 dark:border-neutral-800">
                  {action.icon}
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-800 dark:text-neutral-200 group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                    {action.title}
                  </div>
                  <div className="text-[11px] text-neutral-500 font-sans">{action.subtitle}</div>
                </div>
              </div>
            </button>
          ))}

          {/* Workspaces Section */}
          <div className="px-2 py-1 pt-2 text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
            Workspaces
          </div>
          {workspaces.map((ws) => (
            <button
              key={ws.id}
              onClick={() => {
                onSelectWorkspace(ws.id);
                onClose();
              }}
              className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-[#161a22] text-left transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="p-1.5 rounded-md bg-neutral-100 dark:bg-[#13151b] border border-neutral-200 dark:border-neutral-800">
                  <Shield className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-800 dark:text-neutral-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-300">
                    Switch to {ws.name}
                  </div>
                  <div className="text-[11px] text-neutral-500 font-sans">{ws.description}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
