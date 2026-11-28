import React, { useState } from 'react';
import { ExternalLink, Shield, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import { ecosystemStore, EcosystemUser, CUNY_SSO_LOGIN_URL } from '../data/ecosystemStore';
import { enrichUserWithRbac } from '../utils/rbac';

interface CunyLoginPortalViewProps {
  initialEmail?: string;
  onLoginSuccess?: (user: EcosystemUser) => void;
  onCancel?: () => void;
}

export function CunyLoginPortalView({ onLoginSuccess, onCancel }: CunyLoginPortalViewProps) {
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

  const handleDirectRedirect = () => {
    window.location.href = CUNY_SSO_LOGIN_URL;
  };

  const handleOpenNewTab = () => {
    window.open(CUNY_SSO_LOGIN_URL, '_blank', 'noopener,noreferrer');
  };

  const handleReturnToHub = () => {
    if (pendingUser && onLoginSuccess) {
      const enriched = enrichUserWithRbac(pendingUser);
      ecosystemStore.setCurrentUser(enriched);
      onLoginSuccess(enriched);
    } else if (onCancel) {
      onCancel();
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 sm:p-6 text-center font-sans">
      <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        {/* CUNY Crest Badge */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[#004B87] border-2 border-blue-400/30 flex items-center justify-center font-black text-2xl text-white shadow-lg">
          CU
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-xs font-semibold text-amber-300">
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span>Official Institutional Single Sign-On</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            Official CUNY Login
          </h1>

          <p className="text-xs sm:text-sm text-slate-300">
            Authentication is processed on CUNY's official server (<strong>managelogin.cuny.edu</strong>).
          </p>
        </div>

        {/* Selected Executive Info if available */}
        {pendingUser && (
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-left text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Authenticating Officer:
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                Level {pendingUser.clearanceLevel || (pendingUser.roleLayer === 'ADMIN' ? 3 : 2)} Clearance
              </span>
            </div>
            <div>
              <div className="font-bold text-white text-sm">{pendingUser.name}</div>
              <div className="text-indigo-300 font-medium">{pendingUser.title}</div>
              <div className="text-slate-400 font-mono text-[11px] truncate">{pendingUser.email}</div>
            </div>
            <div className="pt-1 border-t border-slate-800/80 text-[11px] text-slate-400">
              Role permissions will be automatically loaded via RBAC upon authentication.
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3 pt-2">
          {/* Direct Redirection to the exact CUNY SSO page */}
          <button
            type="button"
            onClick={handleDirectRedirect}
            className="w-full py-3.5 px-4 rounded-xl bg-[#004B87] hover:bg-[#003865] text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border border-blue-500/30 hover:scale-[1.01]"
          >
            <span>Proceed to CUNY Sign-On Page</span>
            <ExternalLink className="w-4 h-4 text-amber-300" />
          </button>

          <button
            type="button"
            onClick={handleOpenNewTab}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Open in New Window</span>
          </button>

          {/* Return & Launch Workspace */}
          <button
            type="button"
            onClick={handleReturnToHub}
            className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01]"
          >
            <CheckCircle2 className="w-4 h-4 text-white" />
            <span>
              I Have Signed In → Launch{' '}
              {pendingUser?.roleLayer === 'ADMIN' ? 'Admin Portal' : 'Leader Workspace'}
            </span>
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
