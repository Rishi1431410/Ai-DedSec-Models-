'use client';

import React, { useState } from 'react';
import {
  Shield,
  Lock,
  Mail,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  Zap,
  Terminal,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
  Cpu,
  Layers,
  Globe2,
  Bot,
  X
} from 'lucide-react';
import { DedsecBrand } from '../ui/DedsecBrand';
import { UserPublicProfile } from '@/lib/types';
import { SplineScene } from '@/components/ui/splite';
import { Spotlight } from '@/components/ui/spotlight';
import { Card } from '@/components/ui/card';

interface AuthGateProps {
  onLoginSuccess: (user: UserPublicProfile) => void;
  allowPublicRegistration?: boolean;
  onClose?: () => void;
  initialMessage?: string;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  onLoginSuccess,
  allowPublicRegistration = true,
  onClose,
  initialMessage
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(initialMessage || null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = mode === 'signin' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'signin'
          ? { email, password }
          : { email, password, name: name.trim() || undefined };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Authentication failed');
      }

      onLoginSuccess(data.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const [oauthLoading, setOauthLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setOauthLoading(true);
    try {
      // Dynamic import to support client-side Supabase authentication
      const { supabase } = await import('@/lib/supabase');
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      
      const { data, error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${origin}/`
        }
      });

      if (oauthErr) {
        throw oauthErr;
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in initialization failed. Once deployed, verify your Google OAuth client in Supabase.'
      );
      setOauthLoading(false);
    }
  };

  const handleQuickFillAdmin = () => {
    setEmail('admin1410zx@gmail.com');
    setPassword('AdminZX');
    setMode('signin');
    setError(null);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070c]/90 backdrop-blur-md overflow-y-auto overflow-x-hidden select-none p-3 sm:p-6 lg:p-10 animate-in fade-in duration-200"
    >
      {/* Background Cyber Matrix Grid & Ambient Glows */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293d18_1px,transparent_1px),linear-gradient(to_bottom,#1f293d18_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-fuchsia-600/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Main Container Card with Dynamic Spotlight Cursor Glow */}
      <Card
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-6xl bg-[#090d16]/95 backdrop-blur-2xl border border-neutral-800/80 shadow-[0_16px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(0,243,255,0.08)] rounded-3xl overflow-hidden my-auto"
      >
        <Spotlight className="-top-40 left-0 md:left-60 md:-top-20 opacity-40 dark:opacity-60" size={320} />

        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-5 right-5 z-30 p-2 rounded-xl bg-neutral-900/80 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-700/80 transition-colors cursor-pointer shadow-lg"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[580px] lg:min-h-[640px]">
          
          {/* Left Column: Interactive 3D Robot & Feature Showcase */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 relative flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-neutral-800/60 overflow-hidden">
            
            {/* Top Brand Tag */}
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <DedsecBrand size="sm" glitch={true} subtitle="v2.4 RUNTIME" />
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                  OPERATIONAL
                </span>
              </div>

              {/* Meaningful DedSec Autonomous Intelligence Headline & Subtext */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-neutral-50 via-neutral-200 to-neutral-500 leading-tight">
                Autonomous Cyber Intelligence
              </h1>
              <p className="mt-3 text-sm sm:text-base text-neutral-300 max-w-lg leading-relaxed">
                Deploy unquantized local GGUF models, multi-agent coding swarms, and 1,900+ cybersecurity skills. Complete offline privacy with zero telemetry.
              </p>
            </div>

            {/* Middle: 3D Robot Spline Scene */}
            <div className="relative w-full h-[260px] sm:h-[320px] lg:h-[350px] my-3">
              <SplineScene
                scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
                className="w-full h-full"
              />
            </div>

            {/* Bottom Capabilities Pills */}
            <div className="relative z-10 pt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-neutral-900/80 border border-cyan-500/30 text-cyan-300">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>Local GGUF & Llamafile</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-neutral-900/80 border border-emerald-500/30 text-emerald-300">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zero Cloud Telemetry</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-neutral-900/80 border border-purple-500/30 text-purple-300">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                <span>Multi-Model Battle Arena</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-neutral-900/80 border border-amber-500/30 text-amber-300">
                <Bot className="w-3.5 h-3.5 text-amber-400" />
                <span>1,900+ Injected Skills</span>
              </span>
            </div>
          </div>

          {/* Right Column: Sleek Authentication Form */}
          <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-center bg-[#070b14]/70 relative z-10">
            
            {/* Header / Mode Switcher */}
            <div className="mb-6">
              <div className="flex p-1 rounded-xl bg-[#0d121f] border border-white/5 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-xs'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-xs'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <h2 className="text-xl font-bold text-white tracking-tight">
                {mode === 'signin' ? 'Welcome Back, Operator' : 'Register New Workspace Account'}
              </h2>
              <p className="text-xs text-neutral-400 mt-1">
                {mode === 'signin'
                  ? 'Access your isolated chats, custom API keys, and models.'
                  : 'Start using private AI models with isolated personal keys.'}
              </p>
            </div>

            {/* Notice Banner */}
            {notice && (
              <div className="mb-4 p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-start gap-2.5 text-cyan-300 text-xs animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-cyan-400" />
                <span>{notice}</span>
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-rose-300 text-xs animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Google 1-Click OAuth Sign-In Button */}
            <div className="mb-5">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={oauthLoading}
                className="w-full py-2.5 px-4 bg-white hover:bg-neutral-100 text-neutral-900 rounded-xl text-xs font-semibold shadow-md transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                {oauthLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-neutral-800" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                )}
                <span>
                  {oauthLoading
                    ? 'Connecting to Google...'
                    : mode === 'signin'
                    ? 'Continue with Google'
                    : 'Sign up with Google'}
                </span>
              </button>

              <div className="relative my-4 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/10" />
                </div>
                <span className="relative bg-[#0d121f] px-3 text-[10px] uppercase tracking-wider text-neutral-400 font-mono">
                  Or continue with email
                </span>
              </div>
            </div>

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-mono text-neutral-400 uppercase tracking-wider mb-1.5">
                    Call-Sign / Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                    <input
                      type="text"
                      required={mode === 'signup'}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Operator Zero"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#0d121f] border border-white/10 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-400/80 focus:ring-1 focus:ring-cyan-400/40 transition-all font-mono"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-mono text-neutral-400 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="operator@dedsec.ai"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#0d121f] border border-white/10 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-400/80 focus:ring-1 focus:ring-cyan-400/40 transition-all font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                    Password
                  </label>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-10 py-2.5 bg-[#0d121f] border border-white/10 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-400/80 focus:ring-1 focus:ring-cyan-400/40 transition-all font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/35 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{mode === 'signin' ? 'Authenticate Session' : 'Create Operator Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Fill Admin Button */}
            <div className="mt-6 pt-5 border-t border-white/5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleQuickFillAdmin}
                className="w-full py-2 px-3 bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-700/60 rounded-xl text-[11px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center justify-center gap-2 transition-all cursor-pointer group"
              >
                <KeyRound className="w-3.5 h-3.5 text-cyan-400 group-hover:rotate-12 transition-transform" />
                <span>Fill Root Admin Credentials</span>
              </button>
              <div className="text-center text-[10px] text-neutral-500 font-mono">
                Admin: admin1410zx@gmail.com • Root privileges
              </div>
            </div>

          </div>
        </div>
      </Card>
    </div>
  );
};
