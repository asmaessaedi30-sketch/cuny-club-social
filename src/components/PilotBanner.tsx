import React, { useState } from 'react';
import { AlertTriangle, Info, X, Shield, ChevronRight } from 'lucide-react';

interface PilotBannerProps {
  onLearnMore?: () => void;
}

export function PilotBanner({ onLearnMore }: PilotBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return (
      <div className="bg-amber-950/90 text-amber-200 border-b border-amber-500/30 px-3 py-1 text-[11px] flex items-center justify-between z-50 relative font-sans">
        <div className="flex items-center gap-1.5 truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
          <span className="font-semibold text-amber-300">Pilot Prototype (Testing Only)</span>
          <span className="text-amber-400/80 hidden sm:inline">— Official CUNY Login SSO pending IT domain registration.</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onLearnMore && (
            <button
              type="button"
              onClick={onLearnMore}
              className="text-amber-300 underline font-semibold hover:text-white cursor-pointer"
            >
              SSO Status
            </button>
          )}
          <button
            type="button"
            onClick={() => setDismissed(false)}
            className="text-amber-400 hover:text-white px-1.5 py-0.5 rounded cursor-pointer"
            title="Expand banner"
          >
            Expand
          </button>
        </div>
      </div>
    );
  }

  return (
    <aside
      role="region"
      aria-label="Pilot Prototype Notice"
      className="bg-gradient-to-r from-amber-950 via-slate-950 to-amber-950 text-amber-100 border-b border-amber-500/40 px-3.5 py-2.5 sm:py-2 text-xs relative z-50 shadow-md font-sans"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2.5 flex-1 min-w-0">
          <div className="w-5 h-5 rounded-md bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0 mt-0.5 sm:mt-0">
            <AlertTriangle className="w-3.5 h-3.5" />
          </div>

          <div className="text-[11px] sm:text-xs leading-relaxed text-amber-200/90">
            <strong className="text-amber-300 font-bold">Pilot Preview</strong>
            <span className="text-amber-400 mx-1">—</span>
            <span>
              This is an unverified student prototype for testing and demonstration only. Official CUNY Login SSO is pending IT domain registration. Please do not enter real CUNY passwords or sensitive student information.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          {onLearnMore && (
            <button
              type="button"
              onClick={onLearnMore}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 hover:text-amber-200 border border-amber-400/30 text-[11px] font-bold transition-colors cursor-pointer"
            >
              <Info className="w-3 h-3" />
              <span>SSO Info</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 rounded-md text-amber-400/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Minimize pilot banner"
            title="Minimize banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
