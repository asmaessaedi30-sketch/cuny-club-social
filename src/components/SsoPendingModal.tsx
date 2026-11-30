import React, { useState } from 'react';
import {
  Shield,
  AlertTriangle,
  CheckCircle2,
  X,
  ExternalLink,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Users,
  Lock,
  Clock,
  Info,
  Mail,
  KeyRound,
  Check,
  Copy,
  AlertCircle
} from 'lucide-react';
import {
  SSO_EXPLANATION,
  DEMO_ROLES,
  activateDemoRole,
  CUNY_SSO_CONFIG,
  requestCunyEmailOtp,
  verifyCunyEmailOtp,
  isValidCunyEmail,
  SAMPLE_CUNY_EMAILS
} from '../lib/cunyAuth';
import {
  getActiveSupabaseCredentials,
  saveCustomSupabaseCredentials,
  clearCustomSupabaseCredentials,
} from '../lib/supabaseClient';
import { EcosystemUser, ecosystemStore } from '../data/ecosystemStore';
import { resolveDesignatedDashboard } from '../utils/rbac';

interface SsoPendingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRole: (user: EcosystemUser) => void;
  onOpenRoleSwitcher?: () => void;
}

export function SsoPendingModal({
  isOpen,
  onClose,
  onSelectRole,
  onOpenRoleSwitcher,
}: SsoPendingModalProps) {
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedNotice, setVerifiedNotice] = useState<string | null>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [customUrl, setCustomUrl] = useState(() => getActiveSupabaseCredentials().url);
  const [customKey, setCustomKey] = useState(() => getActiveSupabaseCredentials().anonKey);
  const isSbConfigured = getActiveSupabaseCredentials().isConfigured;

  if (!isOpen) return null;

  const handleLaunchRole = (role: 'MEMBER' | 'LEADER' | 'ADMIN') => {
    const user = activateDemoRole(role);
    onSelectRole(user);
    const designated = resolveDesignatedDashboard(user);
    window.location.hash = designated.hash;
    onClose();
  };

  const handleSendCode = async (targetEmail: string) => {
    setOtpError(null);
    const cleanEmail = targetEmail.trim().toLowerCase();

    if (!isValidCunyEmail(cleanEmail)) {
      setOtpError('Please enter a valid CUNY email (e.g. yourname@spsmail.cuny.edu). Only institutional emails are accepted.');
      return;
    }

    setIsSending(true);
    const res = await requestCunyEmailOtp(cleanEmail);
    setIsSending(false);

    if (res.success) {
      setEmail(cleanEmail);
      setOtpSent(true);
      setOtpCode('');
    } else {
      setOtpError(res.message);
    }
  };

  const handleVerifyCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setOtpError(null);

    if (otpCode.trim().length !== 6) {
      setOtpError('Please enter the complete 6-digit verification code.');
      return;
    }

    setIsVerifying(true);
    const result = await verifyCunyEmailOtp(email, otpCode);
    setIsVerifying(false);

    if (result.success && result.user) {
      setVerifiedNotice(`Identity verified as ${result.user.name} (${result.user.title})!`);
      setTimeout(() => {
        onSelectRole(result.user!);
        const designated = resolveDesignatedDashboard(result.user!);
        window.location.hash = designated.hash;
        onClose();
      }, 1200);
    } else {
      setOtpError(result.error || 'Verification code failed. Please check your email or request a new code.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-start sm:items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200 font-sans">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh]">
        {/* Header */}
        <div className="p-3.5 sm:p-5 bg-gradient-to-r from-slate-950 via-[#004B87] to-slate-900 text-white relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 sm:top-4 sm:right-4 p-1.5 sm:p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div className="flex items-center gap-2.5 sm:gap-3 pr-8 sm:pr-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300 shadow-inner shrink-0">
              <Shield className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
                  CUNY Login (Pending IT SSO Registration)
                </h2>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-400 text-slate-950">
                  Pilot Build
                </span>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-400 text-slate-950">
                  Plan B Active
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-200 truncate">
                Institutional Single Sign-On Status &amp; Tester Guidance
              </p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-3.5 sm:p-5 overflow-y-auto space-y-3.5 sm:space-y-4 flex-1 text-slate-800 overscroll-contain">
          {/* Status Alert Box */}
          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-amber-900 text-xs sm:text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>External Redirection Disabled for Demonstration</span>
            </div>
            <p className="text-[11px] sm:text-xs leading-relaxed text-slate-700">
              {SSO_EXPLANATION.summary}
            </p>
            <div className="pt-0.5 text-[10px] sm:text-[11px] font-semibold text-amber-900">
              🔒 <strong>Security Notice:</strong> {SSO_EXPLANATION.safetyNotice}
            </div>
          </div>

          {/* FEATURED: Plan B CUNY Email OTP Verification */}
          <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-blue-50/80 via-indigo-50/50 to-white border-2 border-[#004B87]/40 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#004B87] text-white flex items-center justify-center font-bold text-xs shrink-0">
                  <Mail className="w-4 h-4 text-amber-300" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                    Plan B: Verify via CUNY Email Code (Active)
                  </h4>
                  <p className="text-[10px] sm:text-[11px] text-slate-600">
                    Authenticates real CUNY SPS students without requiring Central IT approval:
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0 hidden xs:inline">
                Zero IT Lag
              </span>
            </div>

            {verifiedNotice ? (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-center text-xs text-emerald-900 font-bold flex items-center justify-center gap-2 animate-in zoom-in-95">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{verifiedNotice}</span>
              </div>
            ) : !otpSent ? (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Enter your @spsmail.cuny.edu address:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setOtpError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSendCode(email);
                      }}
                      placeholder="e.g. first.last@spsmail.cuny.edu"
                      className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#004B87] font-medium"
                    />
                    <button
                      type="button"
                      disabled={!email.trim()}
                      onClick={() => handleSendCode(email)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#004B87] hover:bg-[#003865] text-white text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      Send Code →
                    </button>
                  </div>
                </div>

                {otpError && (
                  <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start gap-1">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                    <span>{otpError}</span>
                  </div>
                )}

                {/* Quick Chips for Evaluators */}
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Quick Sample Accounts (Click to test):
                  </span>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {SAMPLE_CUNY_EMAILS.map((item) => (
                      <button
                        key={item.email}
                        type="button"
                        onClick={() => {
                          setEmail(item.email);
                          handleSendCode(item.email);
                        }}
                        className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:border-[#004B87] hover:bg-sky-50 text-[10px] font-semibold text-slate-800 transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                      >
                        <span>{item.name}</span>
                        <span className="text-[9px] text-slate-400">({item.badge})</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500">Sent code to: </span>
                    <strong className="text-slate-900">{email}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpError(null);
                    }}
                    className="text-xs text-[#004B87] font-semibold hover:underline cursor-pointer"
                  >
                    Change Email
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-blue-50/90 border border-blue-200 text-blue-950 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-blue-950">
                    <Mail className="w-4 h-4 text-[#004B87] shrink-0" />
                    <span>Check your CUNY SPS inbox</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-700">
                    A secure 6-digit verification code has been dispatched to <strong className="text-slate-900">{email}</strong>.
                    Please check your inbox (including your Outlook junk folder) and enter the 6 digits below.
                  </p>
                </div>

                <form onSubmit={handleVerifyCode} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setOtpCode(val);
                        setOtpError(null);
                      }}
                      placeholder="Enter 6-digit code"
                      className="flex-1 px-3 py-1.5 text-xs font-mono font-bold tracking-widest bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#004B87]"
                    />
                    <button
                      type="submit"
                      disabled={isVerifying || otpCode.length !== 6}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-50 flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isVerifying ? 'Verifying...' : 'Verify Code'}</span>
                    </button>
                  </div>

                  {otpError && (
                    <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start gap-1">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                      <span>{otpError}</span>
                    </div>
                  )}
                </form>

                <div className="pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowConfig(!showConfig)}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <span>⚙️ {isSbConfigured ? 'Supabase Email Relay: Connected' : 'Connect Supabase for Real Email Delivery'}</span>
                  </button>
                  {showConfig && (
                    <div className="mt-2 p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                      <p className="text-[11px] text-slate-600">
                        Paste your Supabase credentials to deliver real OTP emails to your CUNY inbox:
                      </p>
                      <input
                        type="url"
                        value={customUrl}
                        onChange={(e) => setCustomUrl(e.target.value)}
                        placeholder="https://your-project.supabase.co"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono"
                      />
                      <input
                        type="password"
                        value={customKey}
                        onChange={(e) => setCustomKey(e.target.value)}
                        placeholder="Supabase Anon/Public Key"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            saveCustomSupabaseCredentials(customUrl, customKey);
                            setShowConfig(false);
                          }}
                          className="px-3 py-1 bg-[#004B87] text-white rounded-lg font-bold text-xs cursor-pointer"
                        >
                          Save Credentials
                        </button>
                        {isSbConfigured && (
                          <button
                            type="button"
                            onClick={() => {
                              clearCustomSupabaseCredentials();
                              setCustomUrl('');
                              setCustomKey('');
                            }}
                            className="px-3 py-1 bg-red-100 text-red-700 rounded-lg font-semibold text-xs cursor-pointer"
                          >
                            Disconnect
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* IT Handover & Architecture Readiness */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                CUNY IT Integration Handover Readiness:
              </h3>
              <span className="text-[9px] sm:text-[10px] text-slate-500 font-mono">OIDC / SAML 2.0</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {SSO_EXPLANATION.handoverChecklist.map((item, idx) => (
                <div
                  key={idx}
                  className="p-2.5 sm:p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900 text-[11px]">{item.step}</div>
                    <div className="text-[10px] text-slate-600 leading-normal">{item.desc}</div>
                  </div>
                  <div className="mt-1.5 pt-1 border-t border-slate-200 flex items-center gap-1 text-[10px] font-semibold text-indigo-700">
                    <Clock className="w-3 h-3 text-amber-500" />
                    <span>{item.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Testing Recommendation: Demo Role Switcher */}
          <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-indigo-50/80 via-sky-50/60 to-white border-2 border-indigo-200 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#C4F500]" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">Or Test via 1-Click Role Switcher</h4>
                  <p className="text-[10px] sm:text-[11px] text-slate-600 truncate">
                    Explore role-based views without entering an email:
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 shrink-0">
                Mock Data
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {DEMO_ROLES.map((demo) => (
                <button
                  key={demo.role}
                  type="button"
                  onClick={() => handleLaunchRole(demo.role)}
                  className="p-2.5 sm:p-3 rounded-xl border border-indigo-200 bg-white hover:bg-indigo-50/80 hover:border-indigo-400 text-left transition-all group shadow-2xs cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-900">
                        Level {demo.clearanceLevel}
                      </span>
                      {demo.role === 'ADMIN' ? (
                        <Shield className="w-3.5 h-3.5 text-amber-500" />
                      ) : demo.role === 'LEADER' ? (
                        <Users className="w-3.5 h-3.5 text-indigo-600" />
                      ) : (
                        <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-950 leading-snug">
                      {demo.label}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-2 leading-tight">
                      {demo.description}
                    </div>
                  </div>

                  <div className="mt-2 pt-1 border-t border-slate-100 flex items-center justify-between text-[10px] sm:text-[11px] font-bold text-indigo-600 group-hover:text-indigo-700">
                    <span>Launch Role</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              ))}
            </div>

            {onOpenRoleSwitcher && (
              <div className="pt-0.5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRoleSwitcher();
                  }}
                  className="text-[11px] sm:text-xs font-bold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
                >
                  Open Full Role Switcher &amp; Executive Roster →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] sm:text-xs text-slate-500 shrink-0">
          <span className="truncate pr-2">{CUNY_SSO_CONFIG.itContact.department}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-200 text-slate-700 font-semibold transition-colors cursor-pointer shrink-0 text-xs"
          >
            Close &amp; Return
          </button>
        </div>
      </div>
    </div>
  );
}

