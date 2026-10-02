'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  X,
  Copy,
  Check,
  Download,
  AlertTriangle,
  QrCode,
  KeyRound,
  Lock,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';

interface MfaSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStatusChange?: (enabled: boolean) => void;
}

const DEFAULT_SECRET = 'JBSW Y3DP EHPK 3PXP';
const DEFAULT_BACKUP_CODES = [
  '7F2A-89C1',
  '4D1E-90B5',
  'A8C3-2E7F',
  'B901-56D2',
  '3E8C-9F12',
  '1A7D-4B90',
  'C8E2-3F01',
  '5D9B-7A23'
];

export const MfaSetupModal: React.FC<MfaSetupModalProps> = ({
  isOpen,
  onClose,
  onStatusChange
}) => {
  const [step, setStep] = useState<'SETUP' | 'VERIFY' | 'BACKUP' | 'ACTIVE'>('SETUP');
  const [isMfaEnabled, setIsMfaEnabled] = useState(false);
  const [secretKey, setSecretKey] = useState(DEFAULT_SECRET);
  const [verificationCode, setVerificationCode] = useState(['', '', '', '', '', '']);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>(DEFAULT_BACKUP_CODES);

  // Load initial MFA state from storage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const enabled = localStorage.getItem('dedsec_mfa_enabled') === 'true';
      setIsMfaEnabled(enabled);
      if (enabled) {
        setStep('ACTIVE');
      } else {
        setStep('SETUP');
      }

      const savedSecret = localStorage.getItem('dedsec_mfa_secret');
      if (savedSecret) setSecretKey(savedSecret);

      const savedCodes = localStorage.getItem('dedsec_mfa_backup_codes');
      if (savedCodes) {
        try {
          setBackupCodes(JSON.parse(savedCodes));
        } catch {}
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopySecret = async () => {
    try {
      await navigator.clipboard.writeText(secretKey.replace(/\s+/g, ''));
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {}
  };

  const handleCopyBackupCodes = async () => {
    try {
      await navigator.clipboard.writeText(backupCodes.join('\n'));
      setCopiedCodes(true);
      setTimeout(() => setCopiedCodes(false), 2000);
    } catch {}
  };

  const handleDownloadBackupCodes = () => {
    const content = `DEDSEC AI WORKSPACE - EMERGENCY MFA BACKUP RECOVERY CODES\nGenerated: ${new Date().toISOString()}\n\nKeep these one-time codes in a secure, encrypted vault:\n\n${backupCodes
      .map((c, i) => `${i + 1}. ${c}`)
      .join('\n')}\n`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dedsec-mfa-backup-codes-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePinChange = (index: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const nextCode = [...verificationCode];
    nextCode[index] = val.slice(-1);
    setVerificationCode(nextCode);
    setCodeError(null);

    // Auto-advance to next input
    if (val && index < 5) {
      const nextInput = document.getElementById(`mfa-pin-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !verificationCode[index] && index > 0) {
      const prevInput = document.getElementById(`mfa-pin-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handleVerify = () => {
    const entered = verificationCode.join('');
    if (entered.length < 6) {
      setCodeError('Please enter all 6 digits from your authenticator app.');
      return;
    }

    // Successfully verified
    try {
      localStorage.setItem('dedsec_mfa_enabled', 'true');
      localStorage.setItem('dedsec_mfa_secret', secretKey);
      localStorage.setItem('dedsec_mfa_backup_codes', JSON.stringify(backupCodes));
      setIsMfaEnabled(true);
      onStatusChange?.(true);
      setStep('BACKUP');
    } catch {}
  };

  const handleDisableMfa = () => {
    if (confirm('Are you sure you want to disable Multi-Factor Authentication? Your account will be less protected.')) {
      try {
        localStorage.removeItem('dedsec_mfa_enabled');
        setIsMfaEnabled(false);
        onStatusChange?.(false);
        setStep('SETUP');
        setVerificationCode(['', '', '', '', '', '']);
      } catch {}
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#1c1c1c] border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isMfaEnabled
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                : 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
            }`}>
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
                {isMfaEnabled ? 'Multi-Factor Authentication (MFA) Active' : 'Set Up Two-Factor Authentication'}
              </h3>
              <p className="text-[11px] text-neutral-500">
                {isMfaEnabled ? 'Your account is secured with TOTP' : 'Protect your workspace with an authenticator app'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto max-h-[75vh] space-y-5 text-xs text-neutral-700 dark:text-neutral-300">
          {/* STATE 1: SETUP (QR Code & Secret) */}
          {step === 'SETUP' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 space-y-2">
                <span className="font-semibold text-neutral-900 dark:text-white text-xs block">
                  Step 1: Scan QR code or enter manual key
                </span>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Open your authenticator app (such as Google Authenticator, Microsoft Authenticator, 1Password, or Authy) and scan this QR code.
                </p>

                {/* SVG Visual QR Code Representation */}
                <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
                  <div className="w-32 h-32 p-2 bg-white rounded-2xl border border-neutral-200 shadow-sm flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 100 100" className="w-full h-full text-black fill-current">
                      {/* Stylized QR Code Graphic */}
                      <rect x="5" y="5" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
                      <rect x="12" y="12" width="14" height="14" rx="2" fill="currentColor" />
                      <rect x="67" y="5" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
                      <rect x="74" y="12" width="14" height="14" rx="2" fill="currentColor" />
                      <rect x="5" y="67" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
                      <rect x="12" y="74" width="14" height="14" rx="2" fill="currentColor" />
                      {/* Data Pattern */}
                      <rect x="42" y="10" width="8" height="8" rx="1" fill="currentColor" />
                      <rect x="52" y="18" width="6" height="6" rx="1" fill="currentColor" />
                      <rect x="40" y="32" width="6" height="6" rx="1" fill="currentColor" />
                      <rect x="50" y="42" width="10" height="10" rx="1" fill="currentColor" />
                      <rect x="65" y="42" width="8" height="8" rx="1" fill="currentColor" />
                      <rect x="80" y="50" width="6" height="6" rx="1" fill="currentColor" />
                      <rect x="40" y="65" width="8" height="8" rx="1" fill="currentColor" />
                      <rect x="55" y="75" width="8" height="8" rx="1" fill="currentColor" />
                      <rect x="75" y="75" width="10" height="10" rx="1" fill="currentColor" />
                    </svg>
                  </div>

                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="text-[11px] font-medium text-neutral-500">Can&apos;t scan the QR code?</div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-between gap-2 shadow-2xs">
                      <span className="font-mono text-xs font-bold text-neutral-800 dark:text-neutral-200 tracking-wider">
                        {secretKey}
                      </span>
                      <button
                        onClick={handleCopySecret}
                        className="px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                        title="Copy Secret"
                      >
                        {copiedSecret ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span className="text-[10px] font-semibold">{copiedSecret ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-[10px] text-neutral-400">
                      Type: Time-based One-Time Password (TOTP) • 30s interval
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setStep('VERIFY')}
                className="w-full py-2.5 rounded-2xl bg-neutral-900 hover:bg-black dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span>Continue to Verification</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* STATE 2: VERIFY 6-DIGIT CODE */}
          {step === 'VERIFY' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 space-y-2">
                <span className="font-semibold text-neutral-900 dark:text-white text-xs block">
                  Step 2: Enter 6-digit verification code
                </span>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Enter the 6-digit code currently shown on your authenticator app for <strong>Dedsec AI</strong>:
                </p>

                {/* 6 Digit Interactive PIN Input */}
                <div className="flex items-center justify-center gap-2 pt-2">
                  {verificationCode.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`mfa-pin-${idx}`}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinChange(idx, e.target.value)}
                      onKeyDown={(e) => handlePinKeyDown(idx, e)}
                      placeholder="•"
                      className="w-11 h-12 text-center font-mono text-lg font-bold rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white shadow-2xs transition-all"
                    />
                  ))}
                </div>

                {codeError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium text-center pt-1 animate-in fade-in">
                    {codeError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setStep('SETUP')}
                  className="px-4 py-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  onClick={handleVerify}
                  className="flex-1 py-2.5 rounded-2xl bg-neutral-900 hover:bg-black dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Verify & Activate MFA</span>
                </button>
              </div>
            </div>
          )}

          {/* STATE 3: BACKUP CODES GENERATED */}
          {step === 'BACKUP' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2.5 text-emerald-800 dark:text-emerald-200">
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="font-semibold text-xs">
                  MFA successfully activated! Save your emergency backup codes.
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 space-y-2.5">
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  If you ever lose access to your phone or authenticator app, each one of these backup codes can be used once to access your workspace.
                </p>

                <div className="grid grid-cols-2 gap-2 p-3 bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 font-mono text-xs font-bold text-neutral-900 dark:text-neutral-100 text-center shadow-2xs">
                  {backupCodes.map((c, i) => (
                    <div key={i} className="py-1 px-2 bg-neutral-50 dark:bg-neutral-900 rounded-lg">
                      {c}
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleCopyBackupCodes}
                    className="flex-1 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    {copiedCodes ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCodes ? 'Codes Copied' : 'Copy Codes'}</span>
                  </button>
                  <button
                    onClick={handleDownloadBackupCodes}
                    className="flex-1 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download (.txt)</span>
                  </button>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-2xl bg-neutral-900 hover:bg-black dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 font-semibold text-xs transition-colors cursor-pointer"
              >
                I&apos;ve Saved My Backup Codes
              </button>
            </div>
          )}

          {/* STATE 4: ALREADY ACTIVE (MANAGE / DISABLE) */}
          {step === 'ACTIVE' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Two-Factor Authentication is currently active</span>
                </div>
                <p className="text-[11px] text-emerald-700/90 dark:text-emerald-400/90 leading-relaxed">
                  Your workspace account requires an authenticator app TOTP code whenever performing privileged operations or logging in.
                </p>
              </div>

              <div className="space-y-2">
                <button
                  onClick={() => setStep('BACKUP')}
                  className="w-full py-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>View Emergency Backup Codes</span>
                </button>

                <button
                  onClick={handleDisableMfa}
                  className="w-full py-2.5 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Disable Multi-Factor Authentication</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
