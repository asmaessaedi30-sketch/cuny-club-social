import React, { useEffect } from 'react';
import { Loader2, ExternalLink, Shield } from 'lucide-react';

interface CunyLoginPortalViewProps {
  initialEmail?: string;
  onLoginSuccess?: (user: any) => void;
  onCancel?: () => void;
}

export function CunyLoginPortalView({ onCancel }: CunyLoginPortalViewProps) {
  useEffect(() => {
    // Immediately redirect the browser directly to the official CUNY Login portal (login.cuny.edu)
    const timer = setTimeout(() => {
      window.location.href = 'https://login.cuny.edu';
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#004B87] text-white flex flex-col items-center justify-center p-6 text-center font-sans">
      <div className="w-20 h-20 rounded-2xl bg-white/10 border-2 border-white/20 flex items-center justify-center font-black text-3xl text-white mb-6 shadow-xl">
        CU
      </div>

      <div className="max-w-md space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-amber-300">
          <Shield className="w-3.5 h-3.5" />
          <span>Official Institutional SSO</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Redirecting to CUNY Login
        </h1>

        <p className="text-sm text-blue-100 font-medium">
          Taking you to the official authentication portal at <strong className="text-white">login.cuny.edu</strong>...
        </p>

        <div className="py-4">
          <Loader2 className="w-10 h-10 animate-spin mx-auto text-[#F5A800]" />
        </div>

        <p className="text-xs text-blue-200">
          For your security, credentials must only be entered directly on CUNY's official server.
        </p>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href="https://login.cuny.edu"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white text-[#004B87] font-bold text-xs shadow-md hover:bg-blue-50 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <span>Proceed to login.cuny.edu</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-colors cursor-pointer"
            >
              Cancel &amp; Return to Hub
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
