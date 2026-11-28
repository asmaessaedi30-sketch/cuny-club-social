import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { isCunyLoginConfigured, startCunyLogin } from '../lib/cunyAuth';

export function CunyLoginPortalView({ onCancel, onOpenDemo }: { onCancel: () => void; onOpenDemo: () => void }) {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  async function signIn() {
    setStarting(true);
    setError('');
    try {
      await startCunyLogin();
    } catch {
      setError('Could not connect to CUNY Login. Please try again.');
      setStarting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-950 p-8 text-center shadow-2xl space-y-6">
        <h1 className="text-2xl font-extrabold">Sign in to Club Social Hub</h1>
        <p className="text-sm text-slate-300">
          Use your CUNY account. After signing in, you’ll return to Club Social Hub.
        </p>
        {!isCunyLoginConfigured && <p role="status" className="text-sm text-amber-200">CUNY sign-in will be available after CUNY IT registers Club Social Hub.</p>}
        {error && <p role="alert" className="text-sm text-red-200">{error}</p>}
        <button
          type="button"
          onClick={signIn}
          disabled={!isCunyLoginConfigured || starting}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#004B87] px-4 py-3 font-bold hover:bg-[#003865] disabled:opacity-50"
        >
          {starting ? 'Connecting to CUNY Login…' : 'Continue to CUNY Login'}
          <ArrowRight className="h-4 w-4" />
        </button>
        {!isCunyLoginConfigured && (
          <button type="button" onClick={onOpenDemo} className="w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold hover:bg-indigo-500">
            Try the presentation demo
          </button>
        )}
        <button type="button" onClick={onCancel} className="text-sm font-semibold text-slate-300 hover:text-white">
          Back to Club Social Hub
        </button>
      </div>
    </div>
  );
}
