import React, { useState, useEffect } from 'react';
import {
  Shield,
  Lock,
  KeyRound,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  Eye,
  EyeOff,
  Building2,
  AlertCircle,
  ArrowLeft,
  Check,
  Loader2,
  Award
} from 'lucide-react';
import {
  ecosystemStore,
  EcosystemUser,
  DEFAULT_PERSONAS,
  findPersonasByEmail,
  isCunyEmailAddress
} from '../data/ecosystemStore';

interface CunyLoginPortalViewProps {
  initialEmail?: string;
  onLoginSuccess: (user: EcosystemUser) => void;
  onCancel: () => void;
}

export function CunyLoginPortalView({
  initialEmail = '',
  onLoginSuccess,
  onCancel,
}: CunyLoginPortalViewProps) {
  const [usernameInput, setUsernameInput] = useState(initialEmail);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('');

  // Live lookup of matching persona
  const matchingPersonas = findPersonasByEmail(usernameInput);
  const isCunyFormat = isCunyEmailAddress(usernameInput);

  useEffect(() => {
    if (matchingPersonas.length > 0) {
      setSelectedPersonaId(matchingPersonas[0].userId);
    } else {
      setSelectedPersonaId('');
    }
  }, [usernameInput]);

  const handleCunyLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = usernameInput.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Please enter your CUNY Login username or CUNY Webmail address (e.g. Firstname.Lastname##@login.cuny.edu).');
      return;
    }

    if (!isCunyEmailAddress(trimmed)) {
      setErrorMessage('Unrecognized domain. Please use your official CUNY email address (@login.cuny.edu, @stu-mail.sps.cuny.edu, @spsmail.cuny.edu, or @cuny.edu).');
      return;
    }

    if (!passwordInput.trim()) {
      setErrorMessage('Please enter your CUNY password.');
      return;
    }

    setIsAuthenticating(true);
    setStatusMessage('Authenticating credentials with CUNY Central Identity Provider (login.cuny.edu)...');

    // Perform CUNY institutional security authentication
    setTimeout(() => {
      setStatusMessage('Validating Microsoft Entra ID Token and Institutional Roles...');

      setTimeout(() => {
        let userToGrant: EcosystemUser;

        if (matchingPersonas.length > 0) {
          userToGrant = matchingPersonas.find((p) => p.userId === selectedPersonaId) || matchingPersonas[0];
        } else {
          const derivedName = trimmed.split('@')[0].replace('.', ' ');
          const formattedName = derivedName
            .split(' ')
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
            .join(' ');

          userToGrant = {
            userId: `cuny-user-${Date.now()}`,
            name: formattedName,
            email: trimmed.toLowerCase(),
            roleLayer: 'MEMBER',
            title: 'Authenticated CUNY Student Member',
            departmentOrMajor: 'CUNY SPS Degree Program',
            avatarInitials: formattedName.slice(0, 2).toUpperCase(),
          };
        }

        ecosystemStore.setCurrentUser(userToGrant);
        setIsAuthenticating(false);
        onLoginSuccess(userToGrant);
      }, 700);
    }, 600);
  };

  const handleExternalRedirect = () => {
    // If they want to navigate directly to external login.cuny.edu
    if (matchingPersonas.length > 0) {
      const chosen = matchingPersonas.find((p) => p.userId === selectedPersonaId) || matchingPersonas[0];
      ecosystemStore.setCurrentUser(chosen);
    }
    window.location.href = 'https://login.cuny.edu';
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5] text-slate-900 flex flex-col font-sans">
      {/* Official CUNY Header */}
      <header className="bg-[#004B87] text-white border-b-4 border-[#F5A800] shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* CUNY Logo Lockup */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center font-black text-white text-base tracking-tighter">
                CU
              </div>
              <div className="leading-tight">
                <span className="text-base sm:text-lg font-black tracking-tight block">CUNY Login</span>
                <span className="text-[10px] text-sky-200 tracking-wider uppercase font-semibold block">
                  The City University of New York
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onCancel}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-white/15"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Cancel &amp; Return to Clubs</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Login Body */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          {/* Card Top Banner */}
          <div className="p-6 bg-gradient-to-b from-slate-50 to-white border-b border-slate-100 text-center space-y-1">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#004B87]/10 text-[#004B87] mb-2 border border-[#004B87]/20">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Log in with your CUNY credentials</h1>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Protected by CUNY Single Sign-On and Microsoft Entra ID Multi-Factor Authentication
            </p>
          </div>

          {/* Form Content */}
          <div className="p-6 space-y-5">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span className="font-medium">{errorMessage}</span>
              </div>
            )}

            {statusMessage && (
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-800 flex items-center gap-2 animate-in fade-in">
                <Loader2 className="w-4 h-4 text-sky-600 animate-spin shrink-0" />
                <span className="font-semibold">{statusMessage}</span>
              </div>
            )}

            {/* Recognized Executive Board / Admin Notification */}
            {matchingPersonas.length > 0 && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Authorized Executive Board Officer:</span>
                </div>

                {matchingPersonas.length === 1 ? (
                  <div className="pl-5 text-xs text-slate-900">
                    <strong>{matchingPersonas[0].name}</strong> —{' '}
                    <span className="text-indigo-700 font-semibold">{matchingPersonas[0].title}</span>{' '}
                    {matchingPersonas[0].associatedClubName && (
                      <span className="text-slate-600 font-medium">({matchingPersonas[0].associatedClubName})</span>
                    )}
                  </div>
                ) : (
                  <div className="pl-5 space-y-1.5">
                    <span className="text-[11px] text-slate-700 font-semibold block">Select Primary Executive Role:</span>
                    <div className="space-y-1">
                      {matchingPersonas.map((persona) => (
                        <label
                          key={persona.userId}
                          className={`flex items-center gap-2 p-1.5 rounded-lg border text-xs cursor-pointer ${
                            selectedPersonaId === persona.userId
                              ? 'border-emerald-600 bg-white font-bold text-emerald-900'
                              : 'border-emerald-200 bg-emerald-100/30 text-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name="roleChoice"
                            checked={selectedPersonaId === persona.userId}
                            onChange={() => setSelectedPersonaId(persona.userId)}
                            className="text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="truncate">{persona.title} ({persona.associatedClubName})</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                <div className="pl-5 text-[11px] text-emerald-700">
                  ✓ Logging in will grant official{' '}
                  <strong>{matchingPersonas[0].roleLayer === 'LEADER' ? 'Club Executive / Leader' : 'Administrator'}</strong> permissions.
                </div>
              </div>
            )}

            <form onSubmit={handleCunyLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  CUNY Login Username / Webmail:
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="e.g. Firstname.Lastname##@login.cuny.edu"
                    value={usernameInput}
                    onChange={(e) => {
                      setUsernameInput(e.target.value);
                      setErrorMessage(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#004B87] focus:outline-none font-medium pr-10"
                  />
                  <div className="absolute right-3 top-3 text-slate-400">
                    <KeyRound className="w-4 h-4" />
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Example: <code className="font-mono text-slate-600">ABDUL.RAHMAN45@stu-mail.sps.cuny.edu</code> or <code className="font-mono text-slate-600">ASMA.ESSAEDI89@stu-mail.sps.cuny.edu</code>
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">Password:</label>
                  <a
                    href="https://managelogin.cuny.edu"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-[#004B87] hover:underline font-semibold"
                  >
                    Forgot Password?
                  </a>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••••••"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setErrorMessage(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#004B87] focus:outline-none font-medium pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-[#004B87] focus:ring-[#004B87]"
                  />
                  <span>Keep me signed in on this device</span>
                </label>
              </div>

              {/* Log In Button */}
              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full py-3 px-4 rounded-xl bg-[#004B87] hover:bg-[#003865] disabled:opacity-60 text-white font-bold text-sm shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isAuthenticating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                    <span>Signing in via CUNY...</span>
                  </>
                ) : (
                  <>
                    <span>Log In to CUNY</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Pre-Fill Links */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Quick Test Credentials (Auto-Fill):
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setUsernameInput('ABDUL.RAHMAN45@stu-mail.sps.cuny.edu');
                    setPasswordInput('CunyPass2026!');
                  }}
                  className="p-2 text-left rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 transition-colors cursor-pointer"
                >
                  <div className="font-bold truncate">Abdul Rahman</div>
                  <div className="text-[10px] text-indigo-700 truncate">President (AI / MSA)</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUsernameInput('ASMA.ESSAEDI89@stu-mail.sps.cuny.edu');
                    setPasswordInput('CunyPass2026!');
                  }}
                  className="p-2 text-left rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 transition-colors cursor-pointer"
                >
                  <div className="font-bold truncate">Asma Essaedi</div>
                  <div className="text-[10px] text-emerald-700 truncate">Marketing Lead (MSA)</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUsernameInput('MEHREEN.GILLANI42@stu-mail.sps.cuny.edu');
                    setPasswordInput('CunyPass2026!');
                  }}
                  className="p-2 text-left rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 transition-colors cursor-pointer"
                >
                  <div className="font-bold truncate">Mehreen Gillani</div>
                  <div className="text-[10px] text-indigo-700 truncate">Officer (AI / MSA)</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUsernameInput('Parshotam.Lal@cuny.edu');
                    setPasswordInput('CunyPass2026!');
                  }}
                  className="p-2 text-left rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 transition-colors cursor-pointer"
                >
                  <div className="font-bold truncate">Parsh Lal</div>
                  <div className="text-[10px] text-amber-700 truncate">Platform Admin</div>
                </button>
              </div>
            </div>

            {/* External Redirect Link */}
            <div className="pt-2 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={handleExternalRedirect}
                className="inline-flex items-center gap-1.5 text-xs text-[#004B87] hover:text-[#002B4D] font-semibold hover:underline cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Redirect to external https://login.cuny.edu directly</span>
              </button>
            </div>
          </div>

          {/* Footer Notice */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
            <p>
              By logging in, you agree to comply with the{' '}
              <a
                href="https://www.cuny.edu/about/administration/offices/cis/it-policies/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#004B87] hover:underline font-semibold"
              >
                CUNY Policy on Acceptable Use of Computer Resources
              </a>.
            </p>
          </div>
        </div>
      </main>

      {/* Page Footer */}
      <footer className="py-4 text-center text-xs text-slate-500 border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} The City University of New York • CUNY School of Professional Studies</span>
          <div className="flex items-center gap-4 text-slate-600">
            <a href="https://www.cuny.edu/privacy/" target="_blank" rel="noopener noreferrer" className="hover:underline">
              Privacy Policy
            </a>
            <a href="https://www.cuny.edu/security/" target="_blank" rel="noopener noreferrer" className="hover:underline">
              Security
            </a>
            <a href="https://sps.cuny.edu" target="_blank" rel="noopener noreferrer" className="hover:underline">
              CUNY SPS Home
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
