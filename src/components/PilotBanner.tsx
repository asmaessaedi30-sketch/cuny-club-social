import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface PilotBannerProps {
  onLearnMore?: () => void;
}

export function PilotBanner({ onLearnMore }: PilotBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return (
      <div className="bg-[#FFB71B] text-[#011D49] border-b border-[#011D49]/15 px-3 py-1 text-[11px] flex items-center justify-between z-50 relative font-sans">
        <div className="flex items-center gap-1.5 truncate">
          <span className="on-dark w-1.5 h-1.5 rounded-full bg-[#011D49]"></span>
          <span className="font-semibold text-[#011D49]">Pilot Prototype (CUNY SPS Student Life)</span>
          <span className="text-[#011D49] hidden sm:inline">— Sign in with @login.cuny.edu email verification.</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDismissed(false)}
            className="text-[#011D49] hover:text-[#0033A1] px-1.5 py-0.5 rounded cursor-pointer text-[10px] font-semibold"
            title="Expand banner"
          >
            Expand Notice
          </button>
        </div>
      </div>
    );
  }

  return (
    <aside
      role="region"
      aria-label="Pilot Prototype Notice"
      className="bg-[#FFB71B] text-[#011D49] border-b border-[#011D49]/15 px-3.5 py-2 text-xs relative z-50 shadow-md font-sans"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-md bg-[#011D49]/10 border border-[#011D49]/30 flex items-center justify-center text-[#011D49] shrink-0">
            <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </div>

          <div className="text-[11px] sm:text-xs leading-tight sm:leading-relaxed text-[#011D49] truncate sm:whitespace-normal">
            <strong className="text-[#011D49] font-bold">Pilot Preview</strong>
            <span className="text-[#011D49] mx-1">—</span>
            <span>
              Student prototype for testing &amp; demonstration. Sign in with your official <strong>@login.cuny.edu</strong> email for secure verification.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 rounded-md text-[#011D49] hover:text-[#0033A1] hover:bg-[#011D49]/10 transition-colors cursor-pointer"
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
