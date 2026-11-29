import React, { useState } from 'react';
import {
  ExternalLink,
  Shield,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Sparkles,
  Info,
  Clock,
  Lock
} from 'lucide-react';
import { ecosystemStore, EcosystemUser } from '../data/ecosystemStore';
import { enrichUserWithRbac } from '../utils/rbac';
import { SSO_EXPLANATION, activateDemoRole, DEMO_ROLES } from '../lib/cunyAuth';

interface CunyLoginPortalViewProps {
  initialEmail?: string;
  onLoginSuccess?: (user: EcosystemUser) => void;
  onCancel?: () => void;
}

export function CunyLoginPortalView({ onLoginSuccess, onCancel }: CunyLoginPortalViewProps) {
  const [showRedirectNotice, setShowRedirectNotice] = useState(false);
  const [pendingUser, setPendingUser] = useState<EcosystemUser | null>(() => {
    try {
      const stored = localStorage.getItem('cuny_sso_pending_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        return enrichUserWithRbac(parsed);
      }
      return null;
    } catch {
      return null;
    }
  });

  const handleDisabledRedirect = () => {
    setShowRedirectNotice(true);
  };

  const handleLaunchDemoUser = (userToUse: EcosystemUser) => {
    const enriched = enrichUserWithRbac(userToUse);
    ecosystemStore.setCurrentUser(enriched);
    if (onLoginSuccess) {
      onLoginSuccess(enriched);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 sm:p-6 text-center font-sans">
      <div className="w-full max-w-lg bg-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        {/* CUNY Crest Badge */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[#004B87] border-2 border-blue-400/30 flex items-center justify-center font-black text-2xl text-white shadow-lg">
          CU
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-xs font-semibold text-amber-300">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Pending IT SSO Domain Registration</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            Official CUNY Login
          </h1>

          <p className="text-xs sm:text-sm text-slate-300">
            Institutional authentication hub for CUNY SPS student organizations and leadership.
          </p>
        </div>

        {/* Informational Pilot Alert */}
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-left text-xs text-amber-200/90 space-y-2">
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>External Redirection Disabled</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-300">
            To prevent unregistered domain errors during pilot testing, external redirection to CUNY's identity provider is disabled. Please test role workflows safely using the Demo Mode options below.
          </p>
        </div>

        {/* Disabled Redirect Notice Popup */}
        {showRedirectNotice && (
          <div className="p-3.5 rounded-xl bg-blue-500/20 border border-blue-400/40 text-blue-200 text-xs text-left space-y-1.5 animate-in fade-in">
            <div className="font-bold flex items-center gap-1.5 text-white">
              <Info className="w-4 h-4 text-amber-300" />
              <span>External SSO Redirect Intercepted</span>
            </div>
            <p className="text-[11px] text-blue-100">
              The production domain whitelist request is pending with CUNY Central IT. Real credentials are not accepted in this pilot build. Click below to launch in Demo Mode instead.
            </p>
          </div>
        )}

        {/* Selected Persona Info if available */}
        {pendingUser ? (
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-left text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Simulated Persona:
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                Level {pendingUser.clearanceLevel || (pendingUser.roleLayer === 'ADMIN' ? 3 : 2)} Clearance
              </span>
            </div>
            <div>
              <div className="font-bold text-white text-sm">{pendingUser.name}</div>
              <div className="text-indigo-300 font-medium">{pendingUser.title}</div>
            </div>
            <div className="pt-1 border-t border-slate-800/80 text-[11px] text-slate-400">
              Role permissions will be automatically loaded via RBAC upon entering workspace.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-left">
            {DEMO_ROLES.map((d) => (
              <button
                key={d.role}
                type="button"
                onClick={() => handleLaunchDemoUser(d.persona)}
                className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-400 text-xs transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="text-[10px] font-bold text-indigo-300 uppercase">{d.label}</div>
                  <div className="font-bold text-white text-xs mt-1">{d.persona.name}</div>
                </div>
                <div className="mt-2 text-[10px] text-slate-400 font-medium">Test Role →</div>
              </button>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3 pt-2">
          {pendingUser ? (
            <button
              type="button"
              onClick={() => handleLaunchDemoUser(pendingUser)}
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01]"
            >
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span>
                Enter Demo Mode as {pendingUser.name.split(' ')[0]} (
                {pendingUser.roleLayer === 'ADMIN' ? 'Admin Portal' : 'Leader Workspace'})
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleLaunchDemoUser(DEMO_ROLES[0].persona)}
              className="w-full py-3.5 px-4 rounded-xl bg-[#C4F500] hover:bg-[#b8e800] text-slate-950 font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>Enter Demo Preview (Student Member)</span>
            </button>
          )}

          {/* Institutional SSO button (disabled external redirect with explanation) */}
          <button
            type="button"
            onClick={handleDisabledRedirect}
            className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Shield className="w-4 h-4 text-amber-400" />
            <span>Sign in with CUNY Login (Pending IT SSO Registration)</span>
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white font-semibold text-xs border border-slate-800 transition-colors cursor-pointer"
            >
              Cancel &amp; Return to Public Hub
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
