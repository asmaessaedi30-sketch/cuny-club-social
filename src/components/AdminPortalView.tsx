import React, { useState, useEffect } from 'react';
import {
  Shield,
  Users,
  DollarSign,
  FileText,
  Download,
  Copy,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  Building2,
  Filter,
  BarChart3,
  Mail,
  Search,
  AlertTriangle,
  Award,
  Sparkles,
  ExternalLink,
  Database,
  RefreshCw,
  UserPlus,
  UserMinus,
  GraduationCap,
  KeyRound,
  Check,
  X
} from 'lucide-react';
import {
  ecosystemStore,
  EcosystemUser,
  BudgetRequest,
  JoinClubRequest,
  ClubMemberRecord,
  ExecutiveOfficerRecord
} from '../data/ecosystemStore';
import { CLUBS_DATA } from '../data/clubDiscoveryData';
import { isValidCunyEmail } from '../lib/cunyAuth';

interface AdminPortalViewProps {
  currentAdmin: EcosystemUser;
  onExitToStudentView: () => void;
}

export function AdminPortalView({
  currentAdmin,
  onExitToStudentView,
}: AdminPortalViewProps) {
  const [activeTab, setActiveTab] = useState<'requests' | 'executives' | 'rosters' | 'reports'>('requests');
  const [requestFilter, setRequestFilter] = useState<'all' | 'budget' | 'joins'>('all');
  const [selectedClubRoster, setSelectedClubRoster] = useState<string>('all');
  const [selectedExecClub, setSelectedExecClub] = useState<string>('all');
  const [searchMemberQuery, setSearchMemberQuery] = useState('');
  const [searchExecQuery, setSearchExecQuery] = useState('');

  // Local state synced with store
  const [budgetRequests, setBudgetRequests] = useState<BudgetRequest[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinClubRequest[]>([]);
  const [allMembers, setAllMembers] = useState<ClubMemberRecord[]>([]);
  const [executiveOfficers, setExecutiveOfficers] = useState<ExecutiveOfficerRecord[]>([]);

  // Modals for Add / Replace Officer
  const [showAddOfficerModal, setShowAddOfficerModal] = useState(false);
  const [replacingOfficer, setReplacingOfficer] = useState<ExecutiveOfficerRecord | null>(null);

  // New Officer Form State
  const [newOfficerName, setNewOfficerName] = useState('');
  const [newOfficerEmail, setNewOfficerEmail] = useState('');
  const [newOfficerClubId, setNewOfficerClubId] = useState('club-ai');
  const [newOfficerTitle, setNewOfficerTitle] = useState('Club President');
  const [newOfficerLayer, setNewOfficerLayer] = useState<'LEADER' | 'ADMIN'>('LEADER');
  const [addOfficerError, setAddOfficerError] = useState<string | null>(null);

  // Replacement Form State
  const [replacementName, setReplacementName] = useState('');
  const [replacementEmail, setReplacementEmail] = useState('');
  const [replacementTitle, setReplacementTitle] = useState('');
  const [replaceError, setReplaceError] = useState<string | null>(null);

  // Action status / toasts
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [decisionNotesInput, setDecisionNotesInput] = useState<{ [id: string]: string }>({});

  const refreshData = () => {
    setBudgetRequests(ecosystemStore.getBudgetRequests());
    setJoinRequests(ecosystemStore.getJoinRequests());
    setAllMembers(ecosystemStore.getMembers());
    setExecutiveOfficers(ecosystemStore.getExecutiveOfficers());
  };

  useEffect(() => {
    refreshData();
    const unsub = ecosystemStore.subscribe(() => {
      refreshData();
    });
    return () => unsub();
  }, []);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3500);
  };

  // Budget Decision Handler
  const handleBudgetDecision = (id: string, status: 'Approved' | 'Rejected' | 'Under Review') => {
    const notes = decisionNotesInput[id] || (status === 'Approved' ? 'Approved in full by Student Association Admin.' : 'Needs revision.');
    ecosystemStore.reviewBudgetRequest(id, status, currentAdmin.name, notes);
    showToast(`Budget request ${id} marked as ${status}.`);
  };

  // Join Request Decision Handler
  const handleJoinDecision = (id: string, status: 'Approved' | 'Rejected', studentName: string) => {
    ecosystemStore.reviewJoinRequest(id, status, `${currentAdmin.name} (Platform Admin)`);
    showToast(`Join request for ${studentName} ${status.toLowerCase()}.`);
  };

  // Email Copy Handler
  const handleCopyEmails = () => {
    const emailsText = ecosystemStore.exportEmailsText(
      selectedClubRoster === 'all' ? undefined : selectedClubRoster
    );
    if (navigator.clipboard) {
      navigator.clipboard.writeText(emailsText);
      showToast('All email addresses copied to clipboard for direct broadcast mailing!');
    }
  };

  // CSV Download Handler
  const handleDownloadCsv = () => {
    const csvContent = ecosystemStore.exportMembersCsv(
      selectedClubRoster === 'all' ? undefined : selectedClubRoster
    );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `cuny-sps-club-roster-${selectedClubRoster}-${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Downloaded membership roster CSV for CUNY Central reporting.');
  };

  // Add Officer Submit Handler
  const handleAddOfficerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAddOfficerError(null);

    const name = newOfficerName.trim();
    const email = newOfficerEmail.trim().toLowerCase();
    const title = newOfficerTitle.trim();

    if (!name) {
      setAddOfficerError('Please enter the officer full name.');
      return;
    }

    if (!isValidCunyEmail(email)) {
      setAddOfficerError('Officer email must be an authentic CUNY email (@spsmail.cuny.edu, @login.cuny.edu, or @cuny.edu).');
      return;
    }

    if (!title) {
      setAddOfficerError('Please provide an official executive title.');
      return;
    }

    const club = CLUBS_DATA.find((c) => c.clubId === newOfficerClubId);

    ecosystemStore.addExecutiveOfficer({
      name,
      email,
      roleLayer: newOfficerLayer,
      title,
      departmentOrMajor: 'CUNY SPS Student',
      associatedClubId: newOfficerLayer === 'LEADER' ? newOfficerClubId : undefined,
      associatedClubName: newOfficerLayer === 'LEADER' ? (club?.name || 'Student Club') : undefined,
    });

    showToast(`Executive clearance granted to ${name} (${email}).`);
    setShowAddOfficerModal(false);
    setNewOfficerName('');
    setNewOfficerEmail('');
    setNewOfficerTitle('Club President');
  };

  // Replace Officer (Graduation Handover) Submit Handler
  const handleReplaceOfficerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replacingOfficer) return;
    setReplaceError(null);

    const name = replacementName.trim();
    const email = replacementEmail.trim().toLowerCase();
    const title = replacementTitle.trim();

    if (!name) {
      setReplaceError('Please enter incoming successor name.');
      return;
    }

    if (!isValidCunyEmail(email)) {
      setReplaceError('Successor email must be an authentic CUNY email (@spsmail.cuny.edu, @login.cuny.edu, or @cuny.edu).');
      return;
    }

    const result = ecosystemStore.replaceExecutiveOfficer(replacingOfficer.id, {
      name,
      email,
      title: title || replacingOfficer.title,
    });

    if (result.success) {
      showToast(`Handover successful: ${replacingOfficer.name} archived (Graduated). Executive clearance transferred to ${name} (${email}).`);
      setReplacingOfficer(null);
      setReplacementName('');
      setReplacementEmail('');
      setReplacementTitle('');
    } else {
      setReplaceError('Failed to complete handover. Please try again.');
    }
  };

  // Filtered members for roster tab
  const displayedMembers = allMembers.filter((m) => {
    const matchClub = selectedClubRoster === 'all' || m.clubId === selectedClubRoster;
    const matchSearch =
      !searchMemberQuery ||
      m.name.toLowerCase().includes(searchMemberQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(searchMemberQuery.toLowerCase()) ||
      m.clubName.toLowerCase().includes(searchMemberQuery.toLowerCase());
    return matchClub && matchSearch;
  });

  const pendingBudgetCount = budgetRequests.filter((b) => b.status === 'Submitted' || b.status === 'Under Review').length;
  const pendingJoinCount = joinRequests.filter((j) => j.status === 'Pending').length;
  const totalPending = pendingBudgetCount + pendingJoinCount;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Top Admin Bar */}
      <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300 font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                  Demo Mode
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  Platform Governance Portal • Full Admin Clearance
                </span>
                <span className="text-xs text-slate-400">Authenticated: {currentAdmin.name}</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                CUNY SPS Student Association &amp; Platform Governance
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {ecosystemStore.isCloudSyncActive() ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-medium">
                <Database className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>Supabase Live Sync Active</span>
                <button
                  onClick={() => {
                    ecosystemStore.syncFromSupabase();
                    setStatusToast('Synced latest data with Supabase');
                    setTimeout(() => setStatusToast(''), 3000);
                  }}
                  className="ml-1 p-0.5 hover:bg-emerald-500/20 rounded transition-colors"
                  title="Force re-sync"
                >
                  <RefreshCw className="w-3 h-3 text-emerald-300" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs font-medium">
                <Database className="w-3.5 h-3.5 text-amber-400" />
                <span>Local Storage Active (Supabase Ready)</span>
              </div>
            )}

            <button
              onClick={onExitToStudentView}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <ArrowLeft className="w-4 h-4 text-blue-400" />
              <span>Switch to Student Discovery View</span>
            </button>
          </div>
        </div>

        {/* Status Toast */}
        {statusToast && (
          <div className="bg-emerald-600 text-white text-xs font-semibold py-2 px-6 flex items-center justify-center gap-2 shadow-inner">
            <CheckCircle2 className="w-4 h-4" />
            <span>{statusToast}</span>
          </div>
        )}

        {/* Admin Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-2 overflow-x-auto text-xs font-semibold pt-2">
          <button
            onClick={() => setActiveTab('requests')}
            className={`py-3 px-4 border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'requests'
                ? 'border-amber-500 text-amber-400 bg-white/5 rounded-t-lg'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Requests &amp; Approvals ({totalPending} Pending)</span>
          </button>

          <button
            onClick={() => setActiveTab('executives')}
            className={`py-3 px-4 border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'executives'
                ? 'border-amber-500 text-amber-400 bg-white/5 rounded-t-lg font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <KeyRound className="w-4 h-4 text-amber-300" />
            <span>Executive Officers &amp; Handover ({executiveOfficers.filter((o) => o.status === 'Active').length})</span>
          </button>

          <button
            onClick={() => setActiveTab('rosters')}
            className={`py-3 px-4 border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'rosters'
                ? 'border-amber-500 text-amber-400 bg-white/5 rounded-t-lg'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4 text-blue-400" />
            <span>Member Rosters &amp; Email Lists</span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`py-3 px-4 border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'reports'
                ? 'border-amber-500 text-amber-400 bg-white/5 rounded-t-lg'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <span>CUNY Central Compliance &amp; Reports</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full space-y-6">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Recognized Clubs</span>
            <div className="text-2xl font-black text-slate-900 mt-1">{CLUBS_DATA.length}</div>
            <span className="text-[11px] text-emerald-600 font-semibold">100% active standing</span>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Active Club Leaders</span>
            <div className="text-2xl font-black text-slate-900 mt-1">68</div>
            <span className="text-[11px] text-slate-500 font-medium">Co-Chairs &amp; Officers</span>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Student Members</span>
            <div className="text-2xl font-black text-blue-700 mt-1">{allMembers.length}</div>
            <span className="text-[11px] text-blue-600 font-semibold">Verified roster entries</span>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Pending Review Queue</span>
            <div className="text-2xl font-black text-amber-600 mt-1">{totalPending}</div>
            <span className="text-[11px] text-amber-600 font-semibold">Requires admin action</span>
          </div>
        </div>

        {/* TAB 1: Centralized Requests & Approvals */}
        {activeTab === 'requests' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-bold text-slate-900">In-App Requests &amp; Decision Queue</h3>
                  <p className="text-xs text-slate-500">
                    Review incoming budget allocation requests and student membership applications.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setRequestFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      requestFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All ({budgetRequests.length + joinRequests.length})
                  </button>
                  <button
                    onClick={() => setRequestFilter('budget')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      requestFilter === 'budget' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Budget Requests ({budgetRequests.length})
                  </button>
                  <button
                    onClick={() => setRequestFilter('joins')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      requestFilter === 'joins' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Join Applications ({joinRequests.length})
                  </button>
                </div>
              </div>

              {/* Budget Requests Table/Cards */}
              {(requestFilter === 'all' || requestFilter === 'budget') && (
                <div className="space-y-4 pt-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    <span>Club Leader &rarr; Admin Budget Allocation Requests</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {budgetRequests.map((bgt) => (
                      <div
                        key={bgt.id}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-emerald-300 transition-all space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">
                                {bgt.clubName}
                              </span>
                              <h4 className="text-sm font-bold text-slate-900">{bgt.title}</h4>
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              Category: <strong>{bgt.category}</strong> • Submitted by {bgt.submittedBy} ({bgt.submitterEmail}) on {new Date(bgt.submittedAt).toLocaleDateString()}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-lg font-black text-slate-900">${bgt.amount}</span>
                            <span
                              className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                bgt.status === 'Approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : bgt.status === 'Rejected'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {bgt.status}
                            </span>
                          </div>
                        </div>

                        <div className="p-3 bg-white rounded-lg text-xs text-slate-700 border border-slate-200/80">
                          <strong>Justification:</strong> {bgt.justification}
                        </div>

                        {bgt.adminDecisionNotes && (
                          <div className="text-xs text-amber-900 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                            <strong>Recorded Decision ({bgt.reviewedBy}):</strong> {bgt.adminDecisionNotes}
                          </div>
                        )}

                        {/* Admin Action Buttons */}
                        <div className="pt-2 border-t border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <input
                            type="text"
                            placeholder="Add administrative review notes (optional)..."
                            value={decisionNotesInput[bgt.id] || ''}
                            onChange={(e) =>
                              setDecisionNotesInput({ ...decisionNotesInput, [bgt.id]: e.target.value })
                            }
                            className="flex-1 p-2 rounded-lg border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                          />

                          <div className="flex items-center gap-2 self-end">
                            <button
                              onClick={() => handleBudgetDecision(bgt.id, 'Under Review')}
                              className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 text-xs font-semibold transition-colors"
                            >
                              Under Review
                            </button>
                            <button
                              onClick={() => handleBudgetDecision(bgt.id, 'Rejected')}
                              className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 text-xs font-semibold transition-colors"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => handleBudgetDecision(bgt.id, 'Approved')}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve Allocation</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Join Applications Section */}
              {(requestFilter === 'all' || requestFilter === 'joins') && (
                <div className="space-y-4 pt-6 border-t border-slate-200">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span>Campus-Wide Student Join Requests</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {joinRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                              {req.clubName}
                            </span>
                            <h5 className="text-sm font-bold text-slate-900 mt-1">{req.studentName}</h5>
                            <div className="text-xs text-slate-500">{req.studentEmail} • {req.major}</div>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              req.status === 'Approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : req.status === 'Rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          "{req.interestReason}"
                        </p>

                        {req.status === 'Pending' && (
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleJoinDecision(req.id, 'Rejected', req.studentName)}
                              className="px-2.5 py-1 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50"
                            >
                              Decline
                            </button>
                            <button
                              onClick={() => handleJoinDecision(req.id, 'Approved', req.studentName)}
                              className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1 shadow-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve as Admin</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: Executive Leadership & Officer Access Control (Graduation Handover) */}
        {activeTab === 'executives' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 mb-2">
                  <Shield className="w-3.5 h-3.5 text-amber-700" />
                  <span>Executive Access Control &amp; Handover</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">Official Club Executive Roster</h3>
                <p className="text-xs text-slate-500 max-w-2xl leading-relaxed mt-0.5">
                  Only email addresses listed on this active executive roster receive Level 2 (Leader) or Level 3 (Admin) clearance upon email verification. When student leaders graduate, replace or remove their emails below to seamlessly transfer club authority.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setNewOfficerName('');
                  setNewOfficerEmail('');
                  setNewOfficerTitle('Club President');
                  setNewOfficerClubId('club-ai');
                  setNewOfficerLayer('LEADER');
                  setAddOfficerError(null);
                  setShowAddOfficerModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-2 transition-colors shadow-sm cursor-pointer shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Add Executive Member</span>
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchExecQuery}
                  onChange={(e) => setSearchExecQuery(e.target.value)}
                  placeholder="Search executive by name, title, or email..."
                  className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                <select
                  value={selectedExecClub}
                  onChange={(e) => setSelectedExecClub(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  aria-label="Filter executives by club"
                >
                  <option value="all">All Charters &amp; Teams</option>
                  <option value="admin">Platform Administrators</option>
                  {CLUBS_DATA.map((club) => (
                    <option key={club.clubId} value={club.clubId}>
                      {club.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Executives Table / Card List */}
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Executive Officer</th>
                    <th className="px-4 py-3">Official CUNY Email</th>
                    <th className="px-4 py-3">Charter / Organization</th>
                    <th className="px-4 py-3">RBAC Clearance</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {executiveOfficers
                    .filter((exec) => {
                      if (selectedExecClub === 'admin' && exec.roleLayer !== 'ADMIN') return false;
                      if (selectedExecClub !== 'all' && selectedExecClub !== 'admin' && exec.associatedClubId !== selectedExecClub) return false;
                      if (searchExecQuery) {
                        const q = searchExecQuery.toLowerCase();
                        return (
                          exec.name.toLowerCase().includes(q) ||
                          exec.email.toLowerCase().includes(q) ||
                          exec.title.toLowerCase().includes(q) ||
                          (exec.associatedClubName && exec.associatedClubName.toLowerCase().includes(q))
                        );
                      }
                      return true;
                    })
                    .map((officer) => (
                      <tr key={officer.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-300 font-bold flex items-center justify-center text-xs shrink-0 shadow-2xs">
                              {officer.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900">{officer.name}</div>
                              <div className="text-[11px] text-slate-500">{officer.title}</div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 font-mono text-slate-700">
                          {officer.email}
                        </td>

                        <td className="px-4 py-3">
                          {officer.associatedClubName || (officer.roleLayer === 'ADMIN' ? 'Student Association / Platform' : 'Independent')}
                        </td>

                        <td className="px-4 py-3">
                          {officer.roleLayer === 'ADMIN' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                              Level 3 Admin
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
                              Level 2 Leader
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          {officer.status === 'Active' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-300">
                              Graduated (Revoked)
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right">
                          {officer.status === 'Active' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplacingOfficer(officer);
                                  setReplacementName('');
                                  setReplacementEmail('');
                                  setReplacementTitle(officer.title);
                                  setReplaceError(null);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold border border-indigo-200 text-[11px] transition-colors cursor-pointer flex items-center gap-1"
                                title="Transfer office to incoming student upon graduation"
                              >
                                <GraduationCap className="w-3.5 h-3.5" />
                                <span>Replace (Graduation)</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Revoke executive privileges from ${officer.name} (${officer.email})?`)) {
                                    ecosystemStore.removeExecutiveOfficer(officer.id);
                                    setStatusToast(`Executive privileges revoked from ${officer.name}.`);
                                    setTimeout(() => setStatusToast(null), 3500);
                                  }
                                }}
                                className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                title="Revoke officer privileges"
                                aria-label="Revoke officer privileges"
                              >
                                <UserMinus className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium">Archived</span>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Member Rosters & Email List Puller */}
        {activeTab === 'rosters' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">Member Data &amp; Institutional Email Puller</h3>
                <p className="text-xs text-slate-500">
                  Pull verified member rosters, student emails, and academic majors for administrative reporting and announcements.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopyEmails}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Copy className="w-3.5 h-3.5 text-blue-400" />
                  <span>Copy Emails for Broadcast</span>
                </button>

                <button
                  onClick={handleDownloadCsv}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Full CSV Roster</span>
                </button>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <label className="font-semibold text-slate-700 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5 text-slate-500" />
                  <span>Club Roster:</span>
                </label>
                <select
                  value={selectedClubRoster}
                  onChange={(e) => setSelectedClubRoster(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="all">All {CLUBS_DATA.length} Clubs ({allMembers.length} Members Total)</option>
                  {CLUBS_DATA.map((c) => (
                    <option key={c.clubId} value={c.clubId}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  placeholder="Search by name, email, or club..."
                  value={searchMemberQuery}
                  onChange={(e) => setSearchMemberQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Roster Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">Student Name</th>
                    <th className="p-3">CUNY Email</th>
                    <th className="p-3">Club Organization</th>
                    <th className="p-3">Role Designation</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {displayedMembers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400 text-xs">
                        No members matching current criteria.
                      </td>
                    </tr>
                  ) : (
                    displayedMembers.map((m) => (
                      <tr key={m.memberId} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 font-bold text-slate-900">{m.name}</td>
                        <td className="p-3 text-blue-600">
                          <a href={`mailto:${m.email}`} className="hover:underline">
                            {m.email}
                          </a>
                        </td>
                        <td className="p-3 text-indigo-700">{m.clubName}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              m.role.includes('President') || m.role.includes('Chair')
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {m.role}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="text-emerald-700 font-semibold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Institutional & Analytical Reports */}
        {activeTab === 'reports' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">Institutional &amp; CUNY Central Analytical Reports</h3>
                <p className="text-xs text-slate-500">
                  Automated institutional metrics and documentation generated for the CUNY Central Board and Student Life accreditation.
                </p>
              </div>

              <button
                onClick={handleDownloadCsv}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors self-start"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CUNY Central Data Pack (.csv)</span>
              </button>
            </div>

            {/* Compliance Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
                  Club Governance Quota
                </span>
                <div className="text-2xl font-black text-slate-900">{CLUBS_DATA.length} / {CLUBS_DATA.length}</div>
                <p className="text-[11px] text-slate-600">
                  All {CLUBS_DATA.length} student organizations maintain verified officer contacts and active advisor charters.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
                  CUNY Central In-App Workflows
                </span>
                <div className="text-2xl font-black text-emerald-600">Active &amp; Centralized</div>
                <p className="text-[11px] text-slate-600">
                  Paper forms and emails successfully migrated to role-based digital approvals.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
                  Student Verification Tier
                </span>
                <div className="text-2xl font-black text-blue-600">Tier 1 Compliance</div>
                <p className="text-[11px] text-slate-600">
                  Student membership rosters tied directly to institutional `@spsmail.cuny.edu` identities.
                </p>
              </div>
            </div>

            {/* Club Breakdown Table */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-900">Club Membership Directory Summary</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Organization Code</th>
                      <th className="p-3">Club Name</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Verified Leaders</th>
                      <th className="p-3">Roster Count</th>
                      <th className="p-3">Official Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {CLUBS_DATA.map((c) => {
                      const count = allMembers.filter((m) => m.clubId === c.clubId).length;
                      return (
                        <tr key={c.clubId} className="hover:bg-slate-50">
                          <td className="p-3 font-mono text-[11px] font-bold text-slate-600">{c.shortCode}</td>
                          <td className="p-3 font-bold text-slate-900">{c.name}</td>
                          <td className="p-3 text-slate-500">{c.category}</td>
                          <td className="p-3 font-semibold text-indigo-700">2 Co-Chairs</td>
                          <td className="p-3 font-bold text-emerald-700">{count > 0 ? count : 4} Members</td>
                          <td className="p-3 text-blue-600 font-mono text-[11px]">{c.contactEmail}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL: Add New Executive Officer */}
      {showAddOfficerModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-white">Authorize Executive Officer</h3>
                  <p className="text-xs text-slate-300">Grant Level 2 or Level 3 executive clearance</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddOfficerModal(false);
                  setAddOfficerError(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddOfficerSubmit} className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-900 space-y-1">
                <span className="font-bold flex items-center gap-1.5 text-blue-950">
                  <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                  <span>Security Rule: Verified CUNY Email Required</span>
                </span>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  Only emails registered on this roster can receive executive privileges upon entering their CUNY email verification code.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Officer Full Name:</label>
                <input
                  type="text"
                  required
                  value={newOfficerName}
                  onChange={(e) => setNewOfficerName(e.target.value)}
                  placeholder="e.g. Jane Doe"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">CUNY Institutional Email:</label>
                <input
                  type="email"
                  required
                  value={newOfficerEmail}
                  onChange={(e) => {
                    setNewOfficerEmail(e.target.value);
                    setAddOfficerError(null);
                  }}
                  placeholder="e.g. jane.doe42@spsmail.cuny.edu"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Clearance Tier:</label>
                  <select
                    value={newOfficerLayer}
                    onChange={(e) => setNewOfficerLayer(e.target.value as 'LEADER' | 'ADMIN')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                  >
                    <option value="LEADER">Level 2: Club Executive</option>
                    <option value="ADMIN">Level 3: Platform Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Office / Title:</label>
                  <input
                    type="text"
                    required
                    value={newOfficerTitle}
                    onChange={(e) => setNewOfficerTitle(e.target.value)}
                    placeholder="e.g. Club President, Treasurer"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
                  />
                </div>
              </div>

              {newOfficerLayer === 'LEADER' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Chartered Student Club:</label>
                  <select
                    value={newOfficerClubId}
                    onChange={(e) => setNewOfficerClubId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  >
                    {CLUBS_DATA.map((c) => (
                      <option key={c.clubId} value={c.clubId}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {addOfficerError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 font-medium text-[11px] flex items-center gap-1.5">
                  <X className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{addOfficerError}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddOfficerModal(false);
                    setAddOfficerError(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>Grant Executive Clearance</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Replace Officer (Graduation Handover) */}
      {replacingOfficer && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-white">Officer Graduation Handover</h3>
                  <p className="text-xs text-slate-300">Transfer chartered office to incoming elected successor</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReplacingOfficer(null);
                  setReplaceError(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReplaceOfficerSubmit} className="p-5 space-y-4 text-xs">
              {/* Outgoing Officer Summary */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-900 flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-amber-600" />
                    <span>Graduating / Outgoing Officer:</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900">
                    Will Be Revoked &amp; Archived
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-medium pt-1 border-t border-amber-200/60">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Name:</span>
                    <strong className="text-slate-900">{replacingOfficer.name}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Current Office:</span>
                    <span className="text-indigo-900 font-bold">{replacingOfficer.title}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block text-[10px]">CUNY Email (Revoking):</span>
                    <span className="font-mono text-slate-700">{replacingOfficer.email}</span>
                  </div>
                </div>
              </div>

              {/* Incoming Successor Fields */}
              <div className="space-y-3 pt-1">
                <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Incoming Successor Details:</span>
                </h4>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Incoming Student Name:</label>
                  <input
                    type="text"
                    required
                    value={replacementName}
                    onChange={(e) => setReplacementName(e.target.value)}
                    placeholder="e.g. Alex Rivera"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Incoming CUNY Institutional Email:</label>
                  <input
                    type="email"
                    required
                    value={replacementEmail}
                    onChange={(e) => {
                      setReplacementEmail(e.target.value);
                      setReplaceError(null);
                    }}
                    placeholder="e.g. alex.rivera12@spsmail.cuny.edu"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-mono"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Must be @spsmail.cuny.edu, @login.cuny.edu, or @cuny.edu.
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Title / Office:</label>
                  <input
                    type="text"
                    required
                    value={replacementTitle}
                    onChange={(e) => setReplacementTitle(e.target.value)}
                    placeholder="e.g. AI Club President"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
                  />
                </div>
              </div>

              {replaceError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 font-medium text-[11px] flex items-center gap-1.5">
                  <X className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{replaceError}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setReplacingOfficer(null);
                    setReplaceError(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Complete Graduation Handover</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
