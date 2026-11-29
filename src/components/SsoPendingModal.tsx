import React from 'react';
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
  Info
} from 'lucide-react';
import { SSO_EXPLANATION, DEMO_ROLES, activateDemoRole, CUNY_SSO_CONFIG } from '../lib/cunyAuth';
import { EcosystemUser } from '../data/ecosystemStore';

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
  if (!isOpen) return null;

  const handleLaunchRole = (role: 'MEMBER' | 'LEADER' | 'ADMIN') => {
    const user = activateDemoRole(role);
    onSelectRole(user);
    onClose();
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
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">Test Safely via Demo Role Switcher</h4>
                  <p className="text-[10px] sm:text-[11px] text-slate-600 truncate">
                    Explore role-based views without real credentials:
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
