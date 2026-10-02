'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Shield,
  Users,
  Sliders,
  Server,
  Activity,
  UserPlus,
  Key,
  Trash2,
  Check,
  AlertCircle,
  RefreshCw,
  Search,
  Eye,
  EyeOff,
  UserCheck,
  UserX,
  Lock,
  Cpu,
  Zap,
  Globe,
  Database,
  Terminal,
  Layers,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  ShieldAlert,
  Download,
  Megaphone,
  Radio,
  FileCode,
  HardDrive,
  BarChart3,
  CheckCircle2,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { UserPublicProfile, SystemFeatureFlags, Provider } from '@/lib/types';
import { DedsecBrand } from '../ui/DedsecBrand';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserPublicProfile;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  onClose,
  currentUser
}) => {
  const [activeTab, setActiveTab] = useState<
    'OVERVIEW' | 'USERS' | 'FEATURES' | 'PROVIDERS' | 'ROUTING' | 'BROADCAST' | 'DATABASE' | 'LOGS'
  >('OVERVIEW');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Core Data States
  const [users, setUsers] = useState<Array<UserPublicProfile & { conversationsCount: number; customKeysCount?: number }>>([]);
  const [stats, setStats] = useState<any>(null);
  const [features, setFeatures] = useState<SystemFeatureFlags>({
    allowPublicRegistration: true,
    enableWebSearch: true,
    enableSandboxExecution: true,
    enableAutoRouting: true,
    enableSkillCatalog: true,
    enforcePrivacyMode: false,
    defaultModelId: 'auto-agent',
    dailyGlobalTokenLimit: 10000000,
    allowStandardUsersSystemKeys: false,
    maintenanceMode: false,
    broadcastAnnouncement: {
      text: '',
      type: 'info',
      active: false
    }
  });
  const [providers, setProviders] = useState<Provider[]>([]);
  const [dbTelemetry, setDbTelemetry] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // User management states
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | 'ADMIN' | 'USER'>('ALL');
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'user'>('user');

  // Password reset modal
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState('');

  // Broadcast announcement states
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastType, setBroadcastType] = useState<'info' | 'warning' | 'alert'>('info');
  const [broadcastActive, setBroadcastActive] = useState(false);

  // Audit search
  const [logSearch, setLogSearch] = useState('');

  const fetchAllData = async () => {
    setLoading(true);
    try {
      // 1. Stats
      const statsRes = await fetch('/api/admin/stats');
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats);
      }

      // 2. Users
      const usersRes = await fetch('/api/admin/users');
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.users || []);
      }

      // 3. Feature Flags
      const featRes = await fetch('/api/admin/features');
      if (featRes.ok) {
        const featData = await featRes.json();
        if (featData.featureFlags) {
          setFeatures(featData.featureFlags);
          if (featData.featureFlags.broadcastAnnouncement) {
            setBroadcastText(featData.featureFlags.broadcastAnnouncement.text || '');
            setBroadcastType(featData.featureFlags.broadcastAnnouncement.type || 'info');
            setBroadcastActive(Boolean(featData.featureFlags.broadcastAnnouncement.active));
          }
        }
      }

      // 4. Providers
      const provRes = await fetch('/api/providers');
      if (provRes.ok) {
        const provData = await provRes.json();
        setProviders(provData.providers || []);
      }

      // 5. Database Telemetry
      const dbRes = await fetch('/api/admin/database');
      if (dbRes.ok) {
        const dbData = await dbRes.json();
        setDbTelemetry(dbData.telemetry);
      }
    } catch (err: unknown) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchAllData();
    }
  }, [isOpen]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3500);
  };

  // User Handlers
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          email: newEmail,
          password: newPassword,
          name: newName,
          role: newRole
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to create user');

      showToast(`Operator ${newEmail} created successfully!`);
      setIsAddUserOpen(false);
      setNewEmail('');
      setNewPassword('');
      setNewName('');
      fetchAllData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Create user failed', 'error');
    }
  };

  const handleToggleRole = async (userId: string, currentRole: 'admin' | 'user') => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateRole', userId, role: newRole })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update role');

      showToast(`User role updated to ${newRole.toUpperCase()}`);
      fetchAllData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Role update failed', 'error');
    }
  };

  const handleToggleStatus = async (userId: string, currentStatus: 'active' | 'suspended') => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggleStatus', userId, status: newStatus })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update status');

      showToast(`User ${newStatus === 'active' ? 'activated' : 'suspended'}`);
      fetchAllData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingUserId) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resetPassword', userId: resettingUserId, password: resetNewPassword })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to reset password');

      showToast('Password reset successfully!');
      setResettingUserId(null);
      setResetNewPassword('');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Password reset failed', 'error');
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!confirm(`Are you sure you want to permanently delete user "${email}" and their private chats?`)) return;
    try {
      const res = await fetch(`/api/admin/users?id=${userId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to delete user');

      showToast(`User ${email} deleted`);
      fetchAllData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  // Feature Flags & Controls
  const handleUpdateFeature = async (key: keyof SystemFeatureFlags, value: any) => {
    const newFeatures = { ...features, [key]: value };
    setFeatures(newFeatures);
    try {
      const res = await fetch('/api/admin/features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: value })
      });
      if (res.ok) {
        showToast(`Setting "${String(key)}" updated.`);
      }
    } catch {
      showToast('Failed to update setting', 'error');
    }
  };

  // Broadcast Announcement
  const handleSaveBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const announcement = {
      text: broadcastText.trim(),
      type: broadcastType,
      active: broadcastActive,
      updatedAt: new Date().toISOString()
    };
    try {
      const res = await fetch('/api/admin/features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ broadcastAnnouncement: announcement })
      });
      if (res.ok) {
        setFeatures((prev) => ({ ...prev, broadcastAnnouncement: announcement }));
        showToast(broadcastActive ? 'Broadcast announcement published live!' : 'Broadcast banner deactivated.');
      }
    } catch {
      showToast('Failed to save announcement', 'error');
    }
  };

  // Database Vacuum
  const handleVacuumDb = async () => {
    try {
      const res = await fetch('/api/admin/database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'vacuum' })
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || 'Database optimized');
        fetchAllData();
      }
    } catch {
      showToast('Vacuum failed', 'error');
    }
  };

  const handleClearAuditLogs = async () => {
    if (!confirm('Clear all historical system audit logs?')) return;
    try {
      const res = await fetch('/api/admin/database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clearAuditLogs' })
      });
      if (res.ok) {
        showToast('Audit logs cleared');
        fetchAllData();
      }
    } catch {
      showToast('Failed to clear logs', 'error');
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.name.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole =
      userRoleFilter === 'ALL' ||
      (userRoleFilter === 'ADMIN' && u.role === 'admin') ||
      (userRoleFilter === 'USER' && u.role === 'user');
    return matchesSearch && matchesRole;
  });

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 select-none animate-in fade-in duration-200 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl h-[92vh] max-h-[820px] bg-white dark:bg-[#090d16] border border-neutral-200 dark:border-cyan-500/20 rounded-2xl shadow-2xl dark:shadow-[0_0_50px_rgba(0,243,255,0.1)] flex flex-col overflow-hidden text-neutral-900 dark:text-neutral-200 font-sans cursor-default"
      >
        
        {/* Top Command Center Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50 dark:bg-[#070b13]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 border border-cyan-300 dark:border-cyan-500/40 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shadow-sm dark:shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm sm:text-base font-bold tracking-wider text-neutral-900 dark:text-white">
                  DEDSEC COMMAND CENTER
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase bg-cyan-500/10 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-500/40">
                  ROOT ADMIN
                </span>
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono mt-0.5">
                Operator: <span className="text-cyan-600 dark:text-cyan-400">{currentUser.email}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchAllData}
              disabled={loading}
              className="p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:border-cyan-500/40 transition-colors cursor-pointer shadow-xs"
              title="Refresh telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-500' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer shadow-xs"
              title="Close Command Center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Toast Alert Banner */}
        {message && (
          <div
            className={`px-4 py-2 text-xs flex items-center gap-2 transition-all ${
              message.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-300 border-b border-emerald-200 dark:border-emerald-500/30'
                : 'bg-rose-50 dark:bg-rose-950/90 text-rose-800 dark:text-rose-300 border-b border-rose-200 dark:border-rose-500/30'
            }`}
          >
            {message.type === 'success' ? <Check className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            <span>{message.text}</span>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center px-4 pt-3 border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-100/70 dark:bg-[#070b13] overflow-x-auto no-scrollbar gap-1">
          <button
            onClick={() => setActiveTab('OVERVIEW')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-xl transition-all cursor-pointer shrink-0 border-t border-x ${
              activeTab === 'OVERVIEW'
                ? 'bg-white dark:bg-[#090d16] text-cyan-600 dark:text-cyan-400 border-neutral-200 dark:border-cyan-500/40 shadow-xs'
                : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-white/50 dark:hover:bg-neutral-900/40'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Telemetry & Stats</span>
          </button>

          <button
            onClick={() => setActiveTab('USERS')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-xl transition-all cursor-pointer shrink-0 border-t border-x ${
              activeTab === 'USERS'
                ? 'bg-white dark:bg-[#090d16] text-cyan-600 dark:text-cyan-400 border-neutral-200 dark:border-cyan-500/40 shadow-xs'
                : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-white/50 dark:hover:bg-neutral-900/40'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Users ({users.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('FEATURES')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-xl transition-all cursor-pointer shrink-0 border-t border-x ${
              activeTab === 'FEATURES'
                ? 'bg-white dark:bg-[#090d16] text-cyan-600 dark:text-cyan-400 border-neutral-200 dark:border-cyan-500/40 shadow-xs'
                : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-white/50 dark:hover:bg-neutral-900/40'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Feature Flags & Controls</span>
          </button>

          <button
            onClick={() => setActiveTab('PROVIDERS')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-xl transition-all cursor-pointer shrink-0 border-t border-x ${
              activeTab === 'PROVIDERS'
                ? 'bg-white dark:bg-[#090d16] text-cyan-600 dark:text-cyan-400 border-neutral-200 dark:border-cyan-500/40 shadow-xs'
                : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-white/50 dark:hover:bg-neutral-900/40'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Providers ({providers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('BROADCAST')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-xl transition-all cursor-pointer shrink-0 border-t border-x ${
              activeTab === 'BROADCAST'
                ? 'bg-white dark:bg-[#090d16] text-cyan-600 dark:text-cyan-400 border-neutral-200 dark:border-cyan-500/40 shadow-xs'
                : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-white/50 dark:hover:bg-neutral-900/40'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Broadcast Center</span>
          </button>

          <button
            onClick={() => setActiveTab('DATABASE')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-xl transition-all cursor-pointer shrink-0 border-t border-x ${
              activeTab === 'DATABASE'
                ? 'bg-white dark:bg-[#090d16] text-cyan-600 dark:text-cyan-400 border-neutral-200 dark:border-cyan-500/40 shadow-xs'
                : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-white/50 dark:hover:bg-neutral-900/40'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Database & Backups</span>
          </button>
        </div>

        {/* Tab Body Canvas */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-neutral-50/50 dark:bg-transparent">

          {/* TAB 1: OVERVIEW & TELEMETRY */}
          {activeTab === 'OVERVIEW' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              
              {/* 4 Main Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* Total Users */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm relative overflow-hidden">
                  <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 text-xs font-mono mb-2">
                    <span>TOTAL USERS</span>
                    <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  </div>
                  <div className="text-3xl font-extrabold text-neutral-900 dark:text-white font-mono">
                    {stats?.totalUsers ?? users.length}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1 font-mono">
                    {users.filter(u => u.role === 'admin').length} Admins • {users.filter(u => u.status === 'active').length} Active
                  </div>
                </div>

                {/* Conversations */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm relative overflow-hidden">
                  <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 text-xs font-mono mb-2">
                    <span>CONVERSATIONS</span>
                    <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="text-3xl font-extrabold text-neutral-900 dark:text-white font-mono">
                    {stats?.totalConversations ?? 1}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1 font-mono">
                    {stats?.totalMessages ?? 1} Messages logged
                  </div>
                </div>

                {/* Token Volume */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm relative overflow-hidden">
                  <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 text-xs font-mono mb-2">
                    <span>TOKEN VOLUME</span>
                    <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="text-3xl font-extrabold text-neutral-900 dark:text-white font-mono">
                    {(stats?.todayTokens ?? 145658).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1 font-mono">
                    Processed across providers
                  </div>
                </div>

                {/* Models & Providers */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm relative overflow-hidden">
                  <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 text-xs font-mono mb-2">
                    <span>MODELS & PROVIDERS</span>
                    <Server className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="text-3xl font-extrabold text-neutral-900 dark:text-white font-mono">
                    541+
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1 font-mono">
                    {providers.filter(p => p.status === 'ONLINE').length} Providers Online
                  </div>
                </div>
              </div>

              {/* Security & System Telemetry */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-4">
                <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 text-xs font-mono font-bold tracking-wider uppercase">
                  <Cpu className="w-4 h-4" />
                  <span>Security & System Telemetry</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800">
                    <span className="text-[10px] font-mono text-neutral-500 block uppercase">STORAGE MODE</span>
                    <span className="text-xs font-semibold text-neutral-900 dark:text-white font-mono mt-1 block">
                      Local-First JSON + Supabase Sync
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800">
                    <span className="text-[10px] font-mono text-neutral-500 block uppercase">CRYPTOGRAPHY ENGINE</span>
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">
                      AES-256-GCM + PBKDF2 Salted
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800">
                    <span className="text-[10px] font-mono text-neutral-500 block uppercase">ROOT ADMIN STATUS</span>
                    <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 font-mono mt-1 block">
                      LOCKED (admin1410zx@gmail.com)
                    </span>
                  </div>
                </div>
              </div>

              {/* Hardware Performance Gauges */}
              {stats?.hardware && (
                <div className="p-5 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300 text-xs font-mono font-bold uppercase">
                    <HardDrive className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>Host Node Hardware Load</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* CPU */}
                    <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800">
                      <div className="flex justify-between text-xs mb-1.5 font-mono">
                        <span className="text-neutral-600 dark:text-neutral-400">CPU: {stats.hardware.cpuModel || 'Host CPU'}</span>
                        <span className="text-cyan-600 dark:text-cyan-400 font-bold">{stats.hardware.cpuUsagePercent || 14}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all"
                          style={{ width: `${Math.min(stats.hardware.cpuUsagePercent || 14, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* RAM */}
                    <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800">
                      <div className="flex justify-between text-xs mb-1.5 font-mono">
                        <span className="text-neutral-600 dark:text-neutral-400">
                          RAM: {Math.round(stats.hardware.usedRamMb / 1024)}GB / {Math.round(stats.hardware.totalRamMb / 1024)}GB
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {Math.round((stats.hardware.usedRamMb / stats.hardware.totalRamMb) * 100)}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                          style={{
                            width: `${Math.min(
                              Math.round((stats.hardware.usedRamMb / stats.hardware.totalRamMb) * 100),
                              100
                            )}%`
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: USERS MANAGEMENT */}
          {activeTab === 'USERS' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              
              {/* Filter & Action Toolbar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search operators..."
                      className="w-full pl-9 pr-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-cyan-500 shadow-xs"
                    />
                  </div>

                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value as any)}
                    className="py-2 px-3 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-800 dark:text-neutral-300 focus:outline-none shadow-xs"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="ADMIN">Admins Only</option>
                    <option value="USER">Standard Users</option>
                  </select>
                </div>

                <button
                  onClick={() => setIsAddUserOpen(true)}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition cursor-pointer shadow-md shadow-cyan-600/20"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add Operator</span>
                </button>
              </div>

              {/* Users Table */}
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c111d] shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-100/80 dark:bg-neutral-900/60 text-neutral-600 dark:text-neutral-400 font-mono text-[11px]">
                      <th className="py-3 px-4">OPERATOR</th>
                      <th className="py-3 px-4">ROLE</th>
                      <th className="py-3 px-4">STATUS</th>
                      <th className="py-3 px-4">PRIVATE CHATS</th>
                      <th className="py-3 px-4 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60 font-mono">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-neutral-500">
                          No operators match your filter
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((user) => (
                        <tr key={user.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-neutral-900 dark:text-white">{user.name || 'Anonymous'}</div>
                            <div className="text-[11px] text-neutral-500">{user.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                user.role === 'admin'
                                  ? 'bg-cyan-500/10 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-500/30'
                                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700'
                              }`}
                            >
                              {user.role.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] ${
                                user.status === 'active'
                                  ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-transparent'
                                  : 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-transparent'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  user.status === 'active' ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-rose-500 dark:bg-rose-400'
                                }`}
                              />
                              {user.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                            {user.conversationsCount || 0}
                          </td>
                          <td className="py-3 px-4 text-right space-x-1">
                            {/* Toggle Role */}
                            {user.email !== 'admin1410zx@gmail.com' && (
                              <button
                                onClick={() => handleToggleRole(user.id, user.role)}
                                className="p-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition cursor-pointer border border-neutral-200 dark:border-transparent"
                                title={user.role === 'admin' ? 'Demote to user' : 'Promote to admin'}
                              >
                                <Shield className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Reset Password */}
                            <button
                              onClick={() => {
                                setResettingUserId(user.id);
                                setResetNewPassword('');
                              }}
                              className="p-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:text-amber-600 dark:hover:text-amber-300 transition cursor-pointer border border-neutral-200 dark:border-transparent"
                              title="Reset Password"
                            >
                              <Key className="w-3.5 h-3.5" />
                            </button>

                            {/* Toggle Ban / Active */}
                            {user.email !== 'admin1410zx@gmail.com' && (
                              <button
                                onClick={() => handleToggleStatus(user.id, user.status)}
                                className={`p-1.5 rounded-lg transition cursor-pointer ${
                                  user.status === 'active'
                                    ? 'bg-neutral-100 dark:bg-neutral-800 hover:bg-rose-100 dark:hover:bg-rose-950 text-neutral-600 dark:text-neutral-400 hover:text-rose-700 dark:hover:text-rose-300 border border-neutral-200 dark:border-transparent'
                                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900'
                                }`}
                                title={user.status === 'active' ? 'Suspend User' : 'Activate User'}
                              >
                                {user.status === 'active' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                              </button>
                            )}

                            {/* Delete User */}
                            {user.email !== 'admin1410zx@gmail.com' && (
                              <button
                                onClick={() => handleDeleteUser(user.id, user.email)}
                                className="p-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-neutral-600 dark:text-neutral-400 hover:text-rose-700 dark:hover:text-rose-300 transition cursor-pointer border border-neutral-200 dark:border-transparent"
                                title="Delete Operator"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Add User Modal Dialog */}
              {isAddUserOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
                  <form
                    onSubmit={handleCreateUser}
                    className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#0d121f] border border-neutral-200 dark:border-cyan-500/30 space-y-4 shadow-2xl text-neutral-900 dark:text-white"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                      <span className="font-bold text-sm text-neutral-900 dark:text-white">Create New Operator Account</span>
                      <button
                        type="button"
                        onClick={() => setIsAddUserOpen(false)}
                        className="text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <label className="text-xs text-neutral-600 dark:text-neutral-400 font-mono block mb-1">Call-Sign / Name</label>
                      <input
                        type="text"
                        required
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Operator Echo"
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-neutral-600 dark:text-neutral-400 font-mono block mb-1">Email</label>
                      <input
                        type="email"
                        required
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="operator@dedsec.ai"
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-neutral-600 dark:text-neutral-400 font-mono block mb-1">Password</label>
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-neutral-600 dark:text-neutral-400 font-mono block mb-1">Role</label>
                      <select
                        value={newRole}
                        onChange={(e) => setNewRole(e.target.value as any)}
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:outline-none"
                      >
                        <option value="user">Standard User (Isolated BYOK)</option>
                        <option value="admin">Administrator (Full Control)</option>
                      </select>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsAddUserOpen(false)}
                        className="flex-1 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-600/20"
                      >
                        Create Operator
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Password Reset Modal */}
              {resettingUserId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
                  <form
                    onSubmit={handleResetPassword}
                    className="w-full max-w-sm p-6 rounded-2xl bg-white dark:bg-[#0d121f] border border-amber-300 dark:border-amber-500/30 space-y-4 shadow-2xl text-neutral-900 dark:text-white"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                      <span className="font-bold text-sm text-neutral-900 dark:text-white">Reset Operator Password</span>
                      <button
                        type="button"
                        onClick={() => setResettingUserId(null)}
                        className="text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <label className="text-xs text-neutral-600 dark:text-neutral-400 font-mono block mb-1">New Password</label>
                      <input
                        type="password"
                        required
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="Enter new strong password"
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setResettingUserId(null)}
                        className="flex-1 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-md shadow-amber-600/20"
                      >
                        Update Password
                      </button>
                    </div>
                  </form>
                </div>
              )}

            </div>
          )}

          {/* TAB 3: FEATURE FLAGS & CONTROLS */}
          {activeTab === 'FEATURES' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="text-xs text-neutral-600 dark:text-neutral-400 font-mono">
                Configure runtime engine policies, sandbox restrictions, and security guardrails across the platform.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Public Registration */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block">Allow Public Registration</span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-0.5">
                      If disabled, new users cannot register without admin invitation.
                    </span>
                  </div>
                  <button
                    onClick={() => handleUpdateFeature('allowPublicRegistration', !features.allowPublicRegistration)}
                    className={`p-1.5 rounded-xl transition cursor-pointer ${
                      features.allowPublicRegistration ? 'text-cyan-600 dark:text-cyan-400' : 'text-neutral-400 dark:text-neutral-600'
                    }`}
                  >
                    {features.allowPublicRegistration ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                  </button>
                </div>

                {/* Web Search & Scraper */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block">Web Search & Live Crawling</span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-0.5">
                      Enable real-time autonomous web search tools across agents.
                    </span>
                  </div>
                  <button
                    onClick={() => handleUpdateFeature('enableWebSearch', !features.enableWebSearch)}
                    className={`p-1.5 rounded-xl transition cursor-pointer ${
                      features.enableWebSearch ? 'text-cyan-600 dark:text-cyan-400' : 'text-neutral-400 dark:text-neutral-600'
                    }`}
                  >
                    {features.enableWebSearch ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                  </button>
                </div>

                {/* Sandboxed Code Execution */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block">Sandboxed Code Execution</span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-0.5">
                      Allow agents to safely execute code in isolated test sandbox.
                    </span>
                  </div>
                  <button
                    onClick={() => handleUpdateFeature('enableSandboxExecution', !features.enableSandboxExecution)}
                    className={`p-1.5 rounded-xl transition cursor-pointer ${
                      features.enableSandboxExecution ? 'text-cyan-600 dark:text-cyan-400' : 'text-neutral-400 dark:text-neutral-600'
                    }`}
                  >
                    {features.enableSandboxExecution ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                  </button>
                </div>

                {/* Intelligent Auto-Routing */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block">Autonomous Auto-Routing</span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-0.5">
                      Dynamically route coding, reasoning, and security tasks to best models.
                    </span>
                  </div>
                  <button
                    onClick={() => handleUpdateFeature('enableAutoRouting', !features.enableAutoRouting)}
                    className={`p-1.5 rounded-xl transition cursor-pointer ${
                      features.enableAutoRouting ? 'text-cyan-600 dark:text-cyan-400' : 'text-neutral-400 dark:text-neutral-600'
                    }`}
                  >
                    {features.enableAutoRouting ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                  </button>
                </div>

                {/* Enforce Strict Privacy Mode */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block">Enforce Local-Only Privacy</span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-0.5">
                      Block all external cloud providers; force 100% offline GGUF/Ollama.
                    </span>
                  </div>
                  <button
                    onClick={() => handleUpdateFeature('enforcePrivacyMode', !features.enforcePrivacyMode)}
                    className={`p-1.5 rounded-xl transition cursor-pointer ${
                      features.enforcePrivacyMode ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-400 dark:text-neutral-600'
                    }`}
                  >
                    {features.enforcePrivacyMode ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                  </button>
                </div>

                {/* Maintenance Mode */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-rose-600 dark:text-rose-400 block">System Maintenance Mode</span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-0.5">
                      When enabled, only administrators can access the workspace.
                    </span>
                  </div>
                  <button
                    onClick={() => handleUpdateFeature('maintenanceMode', !features.maintenanceMode)}
                    className={`p-1.5 rounded-xl transition cursor-pointer ${
                      features.maintenanceMode ? 'text-rose-600 dark:text-rose-500' : 'text-neutral-400 dark:text-neutral-600'
                    }`}
                  >
                    {features.maintenanceMode ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* TAB 4: PROVIDERS MANAGEMENT */}
          {activeTab === 'PROVIDERS' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-600 dark:text-neutral-400 font-mono">
                  Manage active AI inference backends and local execution engines.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {providers.map((p) => (
                  <div key={p.id} className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                        <span className="font-bold text-sm text-neutral-900 dark:text-white">{p.name}</span>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-400 border border-neutral-200 dark:border-transparent">
                        {p.type}
                      </span>
                    </div>

                    <div className="text-[11px] text-neutral-500 font-mono truncate">
                      {p.baseUrl}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800/80 text-xs">
                      <span className="text-neutral-600 dark:text-neutral-400">
                        {p.isLocal ? 'Offline Hardware Engine' : (p.apiKeyMasked ? 'Root System Key Configured' : 'BYOK Only')}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.isEnabled ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10' : 'text-neutral-500 bg-neutral-100 dark:bg-neutral-800'}`}>
                        {p.isEnabled ? 'ACTIVE' : 'PAUSED'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: BROADCAST CENTER */}
          {activeTab === 'BROADCAST' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div className="text-xs text-neutral-600 dark:text-neutral-400 font-mono">
                Publish a real-time system announcement banner that appears at the top of all user screens.
              </div>

              <form onSubmit={handleSaveBroadcast} className="p-5 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-4">
                <div>
                  <label className="text-xs font-mono text-neutral-700 dark:text-neutral-300 block mb-1.5">Announcement Message</label>
                  <textarea
                    rows={3}
                    value={broadcastText}
                    onChange={(e) => setBroadcastText(e.target.value)}
                    placeholder="e.g. Scheduled maintenance in 15 minutes. Offline models will remain functional."
                    className="w-full p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-mono text-neutral-700 dark:text-neutral-300 block mb-1.5">Alert Level / Color</label>
                    <select
                      value={broadcastType}
                      onChange={(e) => setBroadcastType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:outline-none"
                    >
                      <option value="info">Info Notice (Cyan)</option>
                      <option value="warning">Warning / Notice (Amber)</option>
                      <option value="alert">Critical Alert (Red)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <span className="text-xs font-semibold text-neutral-800 dark:text-white">Broadcast Active</span>
                    <button
                      type="button"
                      onClick={() => setBroadcastActive(!broadcastActive)}
                      className={`p-1 rounded-xl cursor-pointer ${broadcastActive ? 'text-cyan-600 dark:text-cyan-400' : 'text-neutral-400 dark:text-neutral-600'}`}
                    >
                      {broadcastActive ? <ToggleRight className="w-7 h-7" /> : <ToggleLeft className="w-7 h-7" />}
                    </button>
                  </div>
                </div>

                {/* Preview Banner */}
                {broadcastText.trim() && (
                  <div className="pt-2">
                    <span className="text-[10px] font-mono text-neutral-500 uppercase block mb-1">Live Banner Preview:</span>
                    <div
                      className={`p-3 rounded-xl text-xs flex items-center gap-2.5 font-medium ${
                        broadcastType === 'info'
                          ? 'bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/30 text-cyan-800 dark:text-cyan-300'
                          : broadcastType === 'warning'
                          ? 'bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300'
                          : 'bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      <Megaphone className="w-4 h-4 shrink-0" />
                      <span>{broadcastText}</span>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="py-2.5 px-5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition cursor-pointer shadow-md shadow-cyan-600/20"
                >
                  Save & Broadcast
                </button>
              </form>
            </div>
          )}

          {/* TAB 6: DATABASE & BACKUPS */}
          {activeTab === 'DATABASE' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div className="text-xs text-neutral-600 dark:text-neutral-400 font-mono">
                Local-first JSON database telemetry, maintenance operations, and full database export backups.
              </div>

              {/* Database Telemetry Stats */}
              {dbTelemetry && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm">
                    <span className="text-[10px] font-mono text-neutral-500 block uppercase">DB FILE SIZE</span>
                    <span className="text-2xl font-bold font-mono text-neutral-900 dark:text-white mt-1 block">{dbTelemetry.fileSizeKb} KB</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm">
                    <span className="text-[10px] font-mono text-neutral-500 block uppercase">TOTAL CONVERSATIONS</span>
                    <span className="text-2xl font-bold font-mono text-neutral-900 dark:text-white mt-1 block">{dbTelemetry.counts.conversations}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm">
                    <span className="text-[10px] font-mono text-neutral-500 block uppercase">TOTAL MESSAGES</span>
                    <span className="text-2xl font-bold font-mono text-neutral-900 dark:text-white mt-1 block">{dbTelemetry.counts.messages}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm">
                    <span className="text-[10px] font-mono text-neutral-500 block uppercase">AUDIT ENTRIES</span>
                    <span className="text-2xl font-bold font-mono text-neutral-900 dark:text-white mt-1 block">{dbTelemetry.counts.auditLogs}</span>
                  </div>
                </div>
              )}

              {/* Action Operations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Export Full Backup */}
                <div className="p-5 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 text-neutral-900 dark:text-white font-bold text-sm">
                    <Download className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <span>Export Full Database Backup</span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    Download complete encrypted database backup (JSON format) containing all users, settings, and workspaces.
                  </p>
                  <a
                    href="/api/admin/database?action=backup"
                    download
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition cursor-pointer shadow-md shadow-cyan-600/20"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download JSON Backup</span>
                  </a>
                </div>

                {/* Database Vacuum */}
                <div className="p-5 rounded-2xl bg-white dark:bg-[#0c111d] border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 text-neutral-900 dark:text-white font-bold text-sm">
                    <RefreshCw className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Optimize & Vacuum Database</span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    Purge expired authentication sessions, clean orphan task runs, and truncate excessive audit logs.
                  </p>
                  <button
                    onClick={handleVacuumDb}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-transparent text-xs font-semibold transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    <span>Run Database Vacuum</span>
                  </button>
                </div>

              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
