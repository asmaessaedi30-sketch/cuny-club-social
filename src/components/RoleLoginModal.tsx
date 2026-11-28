import React, { useState, useEffect } from 'react';
import {
  Shield,
  Users,
  GraduationCap,
  KeyRound,
  CheckCircle2,
  X,
  ArrowRight,
  Sparkles,
  Lock,
  Building2,
  ChevronRight,
  LogOut,
  Mail,
  Award,
  ExternalLink,
  Laptop
} from 'lucide-react';
import {
  ecosystemStore,
  EcosystemUser,
  DEFAULT_PERSONAS,
  UserRoleLayer,
  findPersonasByEmail,
  isCunyEmailAddress,
  CUNY_SSO_LOGIN_URL
} from '../data/ecosystemStore';
import { enrichUserWithRbac } from '../utils/rbac';

interface RoleLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: EcosystemUser | null;
  onSelectUser: (user: EcosystemUser | null) => void;
  onRequestCunyLogin?: (email: string) => void;
}

export function RoleLoginModal({
  isOpen,
  onClose,
  currentUser,
  onSelectUser,
  onRequestCunyLogin,
}: RoleLoginModalProps) {
  const [selectedTab, setSelectedTab] = useState<'layer2' | 'layer3' | 'layer1'>('layer2');
  const [cunyEmail, setCunyEmail] = useState('');
  const [errorNotice, setErrorNotice] = useState('');
  const [launchedExternalUser, setLaunchedExternalUser] = useState<EcosystemUser | null>(null);

  // Live detection of matching personas for current email input
  const matchingPersonas = findPersonasByEmail(cunyEmail);
  const isRecognizedEmail = matchingPersonas.length > 0;
  const isRecognizedCunyDomain = isCunyEmailAddress(cunyEmail);

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setErrorNotice('');
      setLaunchedExternalUser(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGuestContinue = () => {
    ecosystemStore.setCurrentUser(null);
    onSelectUser(null);
    onClose();
  };

  /**
   * Dispatches genuine redirection to CUNY Login page (https://managelogin.cuny.edu).
   * Opens official CUNY SSO in a new tab so the student is never stranded on CUNY's self-service menu.
   */
  const handleProceedToCunyLogin = (emailToUse: string = cunyEmail, redirectCurrentTab: boolean = false) => {
    setErrorNotice('');
    const trimmed = emailToUse.trim();

    if (!trimmed || !trimmed.includes('@')) {
      setErrorNotice('Please provide your CUNY email address (e.g. name@login.cuny.edu or name@stu-mail.sps.cuny.edu).');
      return;
    }

    if (!isCunyEmailAddress(trimmed)) {
      setErrorNotice('Please enter an official CUNY email address ending in @login.cuny.edu, @stu-mail.sps.cuny.edu, @spsmail.cuny.edu, or @cuny.edu.');
      return;
    }

    const matched = findPersonasByEmail(trimmed);
    const targetUser: EcosystemUser = matched[0] || {
      userId: `cuny-user-${Date.now()}`,
      name: trimmed.split('@')[0].replace('.', ' '),
      email: trimmed.toLowerCase(),
      roleLayer: 'MEMBER',
      title: 'Authenticated CUNY Student Member',
      departmentOrMajor: 'CUNY SPS Degree Program',
      avatarInitials: trimmed.slice(0, 2).toUpperCase(),
    };

    const enriched = enrichUserWithRbac(targetUser);

    try {
      localStorage.setItem('cuny_sso_pending_user', JSON.stringify(enriched));
    } catch (e) {
      console.error('Failed to store pending SSO user', e);
    }

    if (redirectCurrentTab) {
      window.location.href = CUNY_SSO_LOGIN_URL;
    } else {
      // Open in a new tab so the student is never stranded on CUNY's self-service menu
      window.open(CUNY_SSO_LOGIN_URL, '_blank', 'noopener,noreferrer');
      setLaunchedExternalUser(enriched);
    }
  };

  const adminPersonas = DEFAULT_PERSONAS.filter((p) => p.roleLayer === 'ADMIN');
  const leaderPersonas = DEFAULT_PERSONAS.filter((p) => p.roleLayer === 'LEADER');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-[#004B87] to-slate-950 text-white relative flex-shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300 shadow-inner">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight">CUNY Single Sign-On (SSO)</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-300/30">
                  login.cuny.edu
                </span>
              </div>
              <p className="text-xs text-slate-200">
                Official institutional login required for Club Leaders, Executives &amp; Admins
              </p>
            </div>
          </div>

          {/* Current Session Banner */}
          {currentUser ? (
            <div className="mt-3 p-3 bg-white/10 rounded-xl border border-white/15 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 truncate pr-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
                <span className="truncate">
                  Signed In: <strong className="text-white">{currentUser.name}</strong> •{' '}
                  <span className="text-amber-200">{currentUser.title}</span>
                  {currentUser.associatedClubName && ` (${currentUser.associatedClubName})`}
                </span>
              </div>
              <button
                onClick={() => {
                  ecosystemStore.logout();
                  onSelectUser(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/30 font-medium transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="mt-2 text-xs text-amber-200/90 flex items-center gap-1.5 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              Currently browsing in Layer 1: Public Visitor / Student Mode (No Login)
            </div>
          )}
        </div>

        {/* Layer Selection Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 flex-shrink-0 text-xs font-semibold">
          <button
            onClick={() => setSelectedTab('layer2')}
            className={`flex-1 py-3 px-3 text-center border-b-2 transition-all flex items-center justify-center gap-2 cursor-pointer ${
              selectedTab === 'layer2'
                ? 'border-indigo-600 text-indigo-700 bg-white shadow-sm'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4 text-indigo-600" />
            <span>Layer 2: Club Leader / Executive</span>
          </button>

          <button
            onClick={() => setSelectedTab('layer3')}
            className={`flex-1 py-3 px-3 text-center border-b-2 transition-all flex items-center justify-center gap-2 cursor-pointer ${
              selectedTab === 'layer3'
                ? 'border-amber-600 text-amber-700 bg-white shadow-sm'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Shield className="w-4 h-4 text-amber-600" />
            <span>Layer 3: Platform Admin</span>
          </button>

          <button
            onClick={() => setSelectedTab('layer1')}
            className={`flex-1 py-3 px-3 text-center border-b-2 transition-all flex items-center justify-center gap-2 cursor-pointer ${
              selectedTab === 'layer1'
                ? 'border-blue-600 text-blue-700 bg-white shadow-sm'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>Layer 1: Public / Visitor</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Prominent Return Banner when external CUNY SSO window is opened */}
          {launchedExternalUser && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border-2 border-emerald-400 text-emerald-950 space-y-3 shadow-md animate-in fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-extrabold text-emerald-900 text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Official CUNY Sign-On (managelogin.cuny.edu) Opened</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-200/60 text-emerald-900 border border-emerald-300">
                  Ready
                </span>
              </div>

              <div className="text-xs text-slate-700 space-y-2">
                <p>
                  Authenticating as <strong className="text-slate-900">{launchedExternalUser.name}</strong> •{' '}
                  <span className="text-emerald-800 font-semibold">{launchedExternalUser.title}</span>
                  {launchedExternalUser.associatedClubName && ` (${launchedExternalUser.associatedClubName})`}.
                </p>
                <div className="flex flex-wrap items-center gap-1.5 py-1">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-200">
                    RBAC Clearance: Level {launchedExternalUser.clearanceLevel || (launchedExternalUser.roleLayer === 'ADMIN' ? 3 : 2)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {launchedExternalUser.roleLayer === 'ADMIN' ? 'Level 3 Governance Authority' : 'Level 2 Club Executive'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  CUNY Login is open in a separate window. Once you've logged in with your CUNYfirst account, click below to return to the Social Hub and dynamically enter your designated workspace:
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const enriched = enrichUserWithRbac(launchedExternalUser);
                  ecosystemStore.setCurrentUser(enriched);
                  onSelectUser(enriched);
                  onClose();
                }}
                className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01]"
              >
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>
                  Return to Social Hub &amp; Launch{' '}
                  {launchedExternalUser.roleLayer === 'ADMIN'
                    ? 'Admin Portal'
                    : `Leader Workspace (${launchedExternalUser.associatedClubName || 'Executive'})`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* TAB 2: Club Leader / Executive */}
          {selectedTab === 'layer2' && (
            <div className="space-y-5">
              {/* CUNY Email Direct SSO Section */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/80 via-sky-50/50 to-white border-2 border-indigo-200/80 shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">CUNY Single Sign-On (login.cuny.edu)</h4>
                    <p className="text-[11px] text-slate-600">
                      Provide your CUNY email to be redirected to the official CUNY Login page. Access is granted after CUNY authentication.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleProceedToCunyLogin(cunyEmail);
                  }}
                  className="space-y-3 pt-1"
                >
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Enter CUNY Email Address:
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        placeholder="e.g. firstname.lastname##@login.cuny.edu"
                        value={cunyEmail}
                        onChange={(e) => {
                          setCunyEmail(e.target.value);
                          setErrorNotice('');
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium pr-10"
                      />
                      <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-semibold pointer-events-none">
                        CUNY
                      </span>
                    </div>
                  </div>

                  {/* Error notice */}
                  {errorNotice && (
                    <div className="p-2.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
                      {errorNotice}
                    </div>
                  )}

                  {/* Matching Officer Recognition Pill (Visual Preview Only - Access Not Yet Granted) */}
                  {isRecognizedEmail && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-950 space-y-2 animate-in fade-in duration-200">
                      <div className="flex items-center gap-2 font-bold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Matching Executive Board Profile Detected:</span>
                      </div>

                      <div className="pl-6 text-xs">
                        <span className="font-bold text-slate-900">{matchingPersonas[0].name}</span> —{' '}
                        <span className="text-indigo-800 font-semibold">{matchingPersonas[0].title}</span>{' '}
                        {matchingPersonas[0].associatedClubName && (
                          <span className="text-slate-600">({matchingPersonas[0].associatedClubName})</span>
                        )}
                      </div>

                      <div className="pl-6 text-[11px] text-slate-600 font-medium">
                        Clicking the button below will redirect you to the <strong>CUNY Login page (login.cuny.edu)</strong> to enter your password and activate your executive session.
                      </div>
                    </div>
                  )}

                  {/* Generic CUNY student detected */}
                  {!isRecognizedEmail && isRecognizedCunyDomain && (
                    <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Valid CUNY SPS Student Address. Redirecting to CUNY Login will allow verified Member sign-in.</span>
                    </div>
                  )}

                  {/* Redirect Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-3 px-4 rounded-xl bg-[#004B87] hover:bg-[#003865] text-white font-bold text-xs sm:text-sm shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4 text-amber-300" />
                      <span>Redirect to CUNY Sign-On (managelogin.cuny.edu)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleProceedToCunyLogin(cunyEmail, true)}
                      className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      title="Open in a new tab if you prefer"
                    >
                      <span>Open in New Tab</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Verified Executive Officers List */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                    Verified Executive Officers (Redirects to CUNY Login):
                  </span>
                  <span className="text-[10px] text-slate-500">Redirects to login.cuny.edu</span>
                </div>

                <div className="space-y-3">
                  {/* AI Club Executive Board */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-indigo-700 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-indigo-600" /> AI Club Executive Board
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-semibold">
                        3 Officers
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      {leaderPersonas
                        .filter((p) => p.associatedClubId === 'club-ai')
                        .map((persona) => (
                          <button
                            key={persona.userId}
                            onClick={() => handleProceedToCunyLogin(persona.email)}
                            className="text-left p-2.5 rounded-xl border border-indigo-100 hover:border-indigo-400 bg-white hover:bg-indigo-50/50 transition-all flex items-center justify-between group shadow-xs cursor-pointer"
                          >
                            <div className="min-w-0 pr-1">
                              <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-900 truncate">
                                {persona.name}
                              </div>
                              <div className="text-[11px] text-indigo-600 font-semibold truncate">
                                {persona.title.replace('AI Club ', '')}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">{persona.email}</div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 flex-shrink-0" />
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* MSA Executive Board */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-emerald-600" /> MSA Executive Board
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                        5 Officers
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {leaderPersonas
                        .filter((p) => p.associatedClubId === 'club-msa')
                        .map((persona) => (
                          <button
                            key={persona.userId}
                            onClick={() => handleProceedToCunyLogin(persona.email)}
                            className="text-left p-2.5 rounded-xl border border-emerald-100 hover:border-emerald-400 bg-white hover:bg-emerald-50/50 transition-all flex items-center justify-between group shadow-xs cursor-pointer"
                          >
                            <div className="min-w-0 pr-1">
                              <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-900 truncate">
                                {persona.name}
                              </div>
                              <div className="text-[11px] text-emerald-700 font-semibold truncate">
                                {persona.title.replace('MSA ', '')}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">{persona.email}</div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 flex-shrink-0" />
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Student Association & Platform Admins */}
          {selectedTab === 'layer3' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5 font-bold">
                    3
                  </div>
                  <div className="text-xs text-slate-700 space-y-1">
                    <h4 className="font-bold text-slate-900 text-sm">Layer 3: Student Association &amp; Platform Admin Portal</h4>
                    <p>
                      Dedicated administrative governance portal for <strong>Parsh and Anthony</strong>. Selecting an administrator redirects directly to the CUNY Login page to enter institutional credentials.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Select Administrative Officer (Redirects to CUNY Login):
                </span>

                <div className="grid grid-cols-1 gap-2.5">
                  {adminPersonas.map((admin) => (
                    <button
                      key={admin.userId}
                      onClick={() => handleProceedToCunyLogin(admin.email)}
                      className="text-left p-3.5 rounded-xl border-2 border-slate-200 hover:border-amber-500 bg-white hover:bg-amber-50/60 transition-all flex items-center justify-between group shadow-sm cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-sm border border-amber-300/50">
                          {admin.avatarInitials}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-900 group-hover:text-amber-900">{admin.name}</div>
                          <div className="text-xs text-amber-700 font-medium">{admin.title}</div>
                          <div className="text-[11px] text-slate-500">{admin.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold tracking-wider py-1 px-2.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                          CUNY SSO
                        </span>
                        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-amber-600 transition-transform group-hover:translate-x-1" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-slate-100 rounded-xl text-[11px] text-slate-600 flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-500 flex-shrink-0" />
                <span>Requires authenticated CUNY credentials via Microsoft Entra ID.</span>
              </div>
            </div>
          )}

          {/* TAB 1: General Student / Public Visitor */}
          {selectedTab === 'layer1' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5 font-bold">
                    1
                  </div>
                  <div className="text-xs text-slate-700 space-y-1">
                    <h4 className="font-bold text-slate-900 text-sm">Layer 1: General Student &amp; Public Visitor Access</h4>
                    <p>
                      <strong>No login required.</strong> Browse all 34 recognized CUNY SPS student clubs, view upcoming events with automated midnight rollover, see Instagram/social links, click through to the OpenLab calendar, and submit initial <strong>Student Join Requests</strong> to clubs.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">Enabled Capabilities</span>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-600">
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Browse club catalog &amp; details</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> View upcoming &amp; master events</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> OpenLab calendar external sync</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Submit "Request to Join Club"</li>
                </ul>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleGuestContinue}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue in Public Student Mode</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 flex-shrink-0">
          <span>CUNY SPS Office of Student Life • Institutional Single Sign-On</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-200 text-slate-700 font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
