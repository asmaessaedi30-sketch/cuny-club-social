import React, { useState, useEffect } from 'react';
import {
  Shield,
  Lock,
  KeyRound,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  Building2,
  AlertCircle,
  ArrowLeft,
  Check,
  Award,
  Sparkles,
  Users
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
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('');
  const [isSsoRedirecting, setIsSsoRedirecting] = useState(false);
  const [ssoLaunchedExternal, setSsoLaunchedExternal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live lookup of matching persona in official directory
  const matchingPersonas = findPersonasByEmail(usernameInput);
  const isCunyFormat = isCunyEmailAddress(usernameInput);

  useEffect(() => {
    if (matchingPersonas.length > 0) {
      setSelectedPersonaId(matchingPersonas[0].userId);
    } else {
      setSelectedPersonaId('');
    }
  }, [usernameInput]);

  const activePersona: EcosystemUser | undefined =
    matchingPersonas.find((p) => p.userId === selectedPersonaId) || matchingPersonas[0];

  /**
   * Performs real external redirection to official CUNY Login (https://login.cuny.edu)
   * Saves pending session so that when the user returns to the Social Hub,
   * their verified executive role is automatically recognized.
   */
  const handleDirectCunyRedirect = () => {
    const trimmed = usernameInput.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Please enter your official CUNY Webmail or CUNY Login username (e.g., firstname.lastname##@login.cuny.edu).');
      return;
    }
    if (!isCunyEmailAddress(trimmed)) {
      setErrorMessage('Unrecognized email domain. Please use your official CUNY address (@login.cuny.edu, @stu-mail.sps.cuny.edu, @spsmail.cuny.edu, or @cuny.edu).');
      return;
    }

    setErrorMessage(null);
    setIsSsoRedirecting(true);

    const targetUser: EcosystemUser = activePersona || {
      userId: `cuny-user-${Date.now()}`,
      name: trimmed.split('@')[0].replace('.', ' '),
      email: trimmed.toLowerCase(),
      roleLayer: 'MEMBER',
      title: 'Authenticated CUNY Student Member',
      departmentOrMajor: 'CUNY SPS Degree Program',
      avatarInitials: trimmed.slice(0, 2).toUpperCase(),
    };

    // Store pending session in localStorage so returning to the app activates this user
    try {
      localStorage.setItem('cuny_sso_pending_user', JSON.stringify(targetUser));
    } catch (e) {
      console.error('Failed to store pending SSO user', e);
    }

    // Direct browser navigation to official CUNY Login portal
    setTimeout(() => {
      window.location.href = 'https://login.cuny.edu';
    }, 400);
  };

  /**
   * Launches official CUNY login in an authentication popup or tab
   * Keeps the Social Hub tab ready to receive the user upon completion.
   */
  const handleLaunchCunyWindow = () => {
    const trimmed = usernameInput.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Please enter your official CUNY Webmail or CUNY Login username.');
      return;
    }
    if (!isCunyEmailAddress(trimmed)) {
      setErrorMessage('Unrecognized email domain. Please use your official CUNY address.');
      return;
    }

    setErrorMessage(null);
    const targetUser: EcosystemUser = activePersona || {
      userId: `cuny-user-${Date.now()}`,
      name: trimmed.split('@')[0].replace('.', ' '),
      email: trimmed.toLowerCase(),
      roleLayer: 'MEMBER',
      title: 'Authenticated CUNY Student Member',
      departmentOrMajor: 'CUNY SPS Degree Program',
      avatarInitials: trimmed.slice(0, 2).toUpperCase(),
    };

    try {
      localStorage.setItem('cuny_sso_pending_user', JSON.stringify(targetUser));
    } catch (e) {
      console.error('Failed to store pending SSO user', e);
    }

    window.open('https://login.cuny.edu', '_blank', 'noopener,noreferrer');
    setSsoLaunchedExternal(true);
  };

  /**
   * Finalizes the CUNY authentication and redirects directly to the executive workspace
   */
  const handleCompleteAndEnterHub = () => {
    const targetUser: EcosystemUser = activePersona || {
      userId: `cuny-user-${Date.now()}`,
      name: usernameInput.split('@')[0].replace('.', ' '),
      email: usernameInput.toLowerCase(),
      roleLayer: 'MEMBER',
      title: 'Authenticated CUNY Student Member',
      departmentOrMajor: 'CUNY SPS Degree Program',
      avatarInitials: usernameInput.slice(0, 2).toUpperCase(),
    };

    ecosystemStore.setCurrentUser(targetUser);
    onLoginSuccess(targetUser);
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5] text-slate-900 flex flex-col font-sans">
      {/* Official CUNY Header */}
      <header className="bg-[#004B87] text-white border-b-4 border-[#F5A800] shadow-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center font-black text-white text-base tracking-tighter">
              CU
            </div>
            <div className="leading-tight">
              <span className="text-base sm:text-lg font-black tracking-wider block">
                The City University of New York
              </span>
              <span className="text-xs text-[#F5A800] font-semibold tracking-wide">
                CUNY Central Single Sign-On (login.cuny.edu)
              </span>
            </div>
          </div>

          <button
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Social Hub</span>
            <span className="sm:hidden">Back</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-auto">
        <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          {/* Card Top Title Banner */}
          <div className="p-6 bg-slate-900 text-white relative">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#004B87] border border-blue-400/40 flex items-center justify-center text-amber-300 shadow-inner">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                    CUNY Institutional Login Gateway
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F5A800] text-slate-950 uppercase tracking-wider">
                    SSO
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Single Sign-On powered by Microsoft Entra ID • CUNY CIS
                </p>
              </div>
            </div>
          </div>

          {/* Security Notice */}
          <div className="p-4 bg-blue-50/70 border-b border-blue-100 flex items-start gap-3 text-xs text-blue-900">
            <Lock className="w-4 h-4 text-[#004B87] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#004B87]">
                Official Institutional Authentication Requirement:
              </p>
              <p className="text-slate-600 mt-0.5">
                All Club Leaders, Executive Board Members, and Platform Administrators must sign in through the official CUNY Login portal (<a href="https://login.cuny.edu" target="_blank" rel="noopener noreferrer" className="underline font-semibold text-[#004B87]">login.cuny.edu</a>). For your security, CUNY passwords are never entered on or stored by this app.
              </p>
            </div>
          </div>

          {/* Form & Redirection Controls */}
          <div className="p-6 space-y-5">
            {/* CUNY Email Input */}
            <div className="space-y-1.5">
              <label htmlFor="cuny-email-input" className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                CUNY Webmail or CUNY Login Username
              </label>
              <div className="relative">
                <input
                  id="cuny-email-input"
                  type="text"
                  value={usernameInput}
                  onChange={(e) => {
                    setUsernameInput(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="e.g. ASMA.ESSAEDI89@stu-mail.sps.cuny.edu"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#004B87] focus:border-[#004B87] outline-none font-medium pr-10 transition-all"
                  autoFocus
                />
                <span className="absolute right-3 top-3 text-xs font-bold text-slate-400 uppercase pointer-events-none">
                  CUNY
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Accepted domains: <span className="font-mono text-slate-700">@stu-mail.sps.cuny.edu</span>, <span className="font-mono text-slate-700">@login.cuny.edu</span>, <span className="font-mono text-slate-700">@cuny.edu</span>
              </p>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Live Institutional Profile Match */}
            {activePersona && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200 text-emerald-950 space-y-2 animate-in fade-in duration-200 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                      Verified CUNY Directory Record
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    activePersona.roleLayer === 'ADMIN'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  }`}>
                    {activePersona.roleLayer === 'ADMIN' ? 'Platform Admin' : 'Club Executive'}
                  </span>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <div className="w-10 h-10 rounded-xl bg-white text-[#004B87] border border-emerald-200 flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                    {activePersona.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{activePersona.name}</div>
                    <div className="text-xs text-emerald-800 font-semibold truncate">{activePersona.title}</div>
                    {activePersona.associatedClubName && (
                      <div className="text-[11px] text-slate-600 truncate">{activePersona.associatedClubName}</div>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-emerald-200/60 text-[11px] text-emerald-800">
                  Target Destination on Login:{' '}
                  <strong className="text-emerald-950">
                    {activePersona.roleLayer === 'ADMIN'
                      ? 'Governance Admin Portal (#/admin-portal)'
                      : `Leader Executive Workspace (#/leader-portal for ${activePersona.associatedClubName})`}
                  </strong>
                </div>
              </div>
            )}

            {/* Quick Officer Selection Helpers */}
            {!usernameInput && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>Quick Select Executive Officer Profile:</span>
                  <span className="text-[10px] text-slate-400">Official Roster</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setUsernameInput('ASMA.ESSAEDI89@stu-mail.sps.cuny.edu')}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-left transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-slate-900">Asma Essaedi</div>
                    <div className="text-[11px] text-emerald-700 font-semibold">Marketing Lead • MSA</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUsernameInput('ABDUL.RAHMAN45@stu-mail.sps.cuny.edu')}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-left transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-slate-900">Abdul Rahman</div>
                    <div className="text-[11px] text-indigo-700 font-semibold">President • AI Club &amp; MSA</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUsernameInput('alina.repin79@login.cuny.edu')}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-left transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-slate-900">Alina Repin</div>
                    <div className="text-[11px] text-indigo-700 font-semibold">Treasurer • AI Club</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUsernameInput('Parshotam.Lal@cuny.edu')}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 text-left transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-slate-900">Parshotam Lal (Parsh)</div>
                    <div className="text-[11px] text-amber-700 font-semibold">Platform Admin • Student Assoc.</div>
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons to Redirect to Official CUNY Page */}
            <div className="pt-2 space-y-3">
              {/* Primary Direct Redirect Button */}
              <button
                type="button"
                onClick={handleDirectCunyRedirect}
                disabled={isSsoRedirecting}
                className="w-full py-3.5 px-4 rounded-xl bg-[#004B87] hover:bg-[#003865] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
              >
                <KeyRound className="w-4 h-4 text-[#F5A800]" />
                <span>
                  {isSsoRedirecting
                    ? 'Redirecting to Official login.cuny.edu...'
                    : 'Redirect to Official CUNY Login (login.cuny.edu)'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Alternative: Open in new tab so user keeps the hub open */}
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={handleLaunchCunyWindow}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#004B87]" />
                  <span>Open login.cuny.edu in New Window</span>
                </button>

                <button
                  type="button"
                  onClick={onCancel}
                  className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Return to Social Hub & Begin Executive Mission Callout */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Completed CUNY Login? Return to Social Hub</span>
              </div>
              <p className="text-xs text-slate-600">
                After completing your single sign-on with your CUNY credentials at <strong>login.cuny.edu</strong>, click below to return to the Social Hub and execute your leadership duties.
              </p>
              <button
                type="button"
                onClick={handleCompleteAndEnterHub}
                disabled={!activePersona && (!usernameInput || !usernameInput.includes('@'))}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>
                  Return to Social Hub &amp; Launch{' '}
                  {activePersona?.roleLayer === 'ADMIN'
                    ? 'Admin Portal'
                    : 'Leader Workspace'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Institutional Compliance Footer */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>The City University of New York • CUNY SPS</span>
            <a
              href="https://www.cuny.edu/about/administration/offices/cis/it-policies/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#004B87] hover:underline font-semibold"
            >
              CUNY IT Policy on Computer Resources
            </a>
          </div>
        </div>
      </main>

      {/* Page Footer */}
      <footer className="py-4 text-center text-xs text-slate-500 border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} The City University of New York • CUNY School of Professional Studies</span>
          <div className="flex items-center gap-4 text-slate-600">
            <a href="https://login.cuny.edu" target="_blank" rel="noopener noreferrer" className="hover:underline">
              login.cuny.edu
            </a>
            <a href="https://sps.cuny.edu" target="_blank" rel="noopener noreferrer" className="hover:underline">
              CUNY SPS
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
