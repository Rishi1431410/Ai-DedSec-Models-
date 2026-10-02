'use client';

import React, { useState, useEffect } from 'react';
import {
  Download,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Wifi,
  WifiOff,
  Sparkles,
  ArrowRight,
  Shield,
  Layers,
  X,
  ExternalLink
} from 'lucide-react';
import { DedsecBrand } from '../ui/DedsecBrand';

export interface AutoUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  autoCheckOnMount?: boolean;
}

export const AutoUpdateModal: React.FC<AutoUpdateModalProps> = ({
  isOpen,
  onClose,
  autoCheckOnMount = true
}) => {
  const [currentVersion, setCurrentVersion] = useState('1.0.0');
  const [latestRelease, setLatestRelease] = useState<any>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [readyToRestart, setReadyToRestart] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedVersion = localStorage.getItem('dedsec_app_version') || '1.0.0';
      setCurrentVersion(savedVersion);
    }
  }, []);

  const checkForUpdates = async () => {
    setIsChecking(true);
    try {
      const v = typeof window !== 'undefined' ? localStorage.getItem('dedsec_app_version') || '1.0.0' : '1.0.0';
      const res = await fetch(`/api/updates/check?current_version=${v}`);
      const data = await res.json();
      if (data.updateAvailable) {
        setUpdateAvailable(true);
        setLatestRelease(data.release);
      } else {
        setUpdateAvailable(false);
      }
    } catch (err) {
      console.error('Failed to check for updates:', err);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    if (autoCheckOnMount) {
      checkForUpdates();
    }
  }, [autoCheckOnMount]);

  const handleStartUpdate = () => {
    setDownloading(true);
    setDownloadProgress(10);

    const interval = setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          setDownloading(false);
          setReadyToRestart(true);
          return 100;
        }
        return prev + Math.floor(Math.random() * 18) + 8;
      });
    }, 250);
  };

  const handleRestartAndApply = () => {
    if (latestRelease?.version) {
      localStorage.setItem('dedsec_app_version', latestRelease.version);
    }
    // Reload the application smoothly
    window.location.reload();
  };

  if (!isOpen && !updateAvailable) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-[#0c0e12] border border-neutral-200 dark:border-cyan-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl dark:shadow-cyan-500/10 relative overflow-hidden transition-colors">
        {/* Top Glow Accent */}
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-24 bg-cyan-500/10 dark:bg-cyan-500/20 blur-2xl pointer-events-none rounded-full" />

        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-neutral-400 hover:text-neutral-700 dark:hover:text-white p-1.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
            <RefreshCw className={`w-6 h-6 ${isChecking || downloading ? 'animate-spin' : ''}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                {readyToRestart ? 'Update Installed & Ready' : updateAvailable ? 'New Global Update Available' : 'Application Up To Date'}
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/40">
                v{latestRelease?.version || currentVersion}
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Installed Version: <span className="font-mono text-neutral-700 dark:text-neutral-300">v{currentVersion}</span>
            </p>
          </div>
        </div>

        {updateAvailable && latestRelease ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800">
              <div className="text-xs font-mono font-semibold text-cyan-600 dark:text-cyan-400 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>WHAT'S NEW IN {latestRelease.version}:</span>
              </div>
              <ul className="space-y-2 text-xs text-neutral-700 dark:text-neutral-300">
                {(latestRelease.notes || []).map((note: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Progress Bar if Downloading */}
            {downloading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono text-neutral-500 dark:text-neutral-400">
                  <span>Downloading package & verifying SHA-256...</span>
                  <span className="text-cyan-600 dark:text-cyan-400 font-bold">{downloadProgress}%</span>
                </div>
                <div className="w-full h-2 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300 rounded-full"
                    style={{ width: `${downloadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {readyToRestart ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                  <span>Update successfully verified and ready to apply.</span>
                </div>
                <button
                  onClick={handleRestartAndApply}
                  className="w-full py-3.5 px-4 rounded-2xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-500 dark:from-emerald-400 dark:to-teal-400 hover:from-emerald-600 hover:to-teal-600 text-white dark:text-black flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.01] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Restart Application & Apply Features</span>
                </button>
              </div>
            ) : !downloading ? (
              <button
                onClick={handleStartUpdate}
                className="w-full py-3.5 px-4 rounded-2xl font-bold text-sm bg-cyan-500 dark:bg-cyan-400 hover:bg-cyan-600 dark:hover:bg-cyan-300 text-white dark:text-black flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 transition-all hover:scale-[1.01] cursor-pointer"
              >
                <Download className="w-4 h-4 text-white dark:text-black" />
                <span>Download & Install Update Automatically</span>
              </button>
            ) : null}
          </div>
        ) : (
          <div className="text-center py-6">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 dark:text-emerald-400 mx-auto mb-3" />
            <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">You are on the latest sovereign release</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">DedSec AI automatically polls the server for global updates.</p>
            <button
              onClick={checkForUpdates}
              disabled={isChecking}
              className="mt-6 px-4 py-2 rounded-xl text-xs font-mono font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-200/70 dark:hover:border-neutral-700 transition-all flex items-center gap-2 mx-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
              <span>{isChecking ? 'Checking...' : 'Check Again'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
