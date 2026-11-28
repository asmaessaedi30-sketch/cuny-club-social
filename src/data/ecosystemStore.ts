/**
 * Ecosystem State & Role-Based Store for CUNY SPS Club Social Hub
 * Supports the 3 distinct access layers:
 *   - Layer 1: General Students / Public Visitors (No login required)
 *   - Layer 2: Club Members & Club Leaders / Executives (CUNY email login)
 *   - Layer 3: Student Association & Platform Admins (Parsh, Anthony)
 */

import {
  isSupabaseConfigured,
  fetchJoinRequestsFromSupabase,
  saveJoinRequestToSupabase,
  fetchBudgetRequestsFromSupabase,
  saveBudgetRequestToSupabase,
  fetchCollabRequestsFromSupabase,
  saveCollabRequestToSupabase,
  fetchMembersFromSupabase,
  insertMemberToSupabase,
  subscribeToRealtimeEcosystem,
} from '../lib/supabaseClient';

export type UserRoleLayer = 'GUEST' | 'MEMBER' | 'LEADER' | 'ADMIN';

export interface EcosystemUser {
  userId: string;
  name: string;
  email: string;
  roleLayer: UserRoleLayer;
  title: string;
  departmentOrMajor: string;
  associatedClubId?: string;
  associatedClubName?: string;
  leaderClubIds?: string[];
  isPlatformAdmin?: boolean;
  avatarInitials: string;
  permissions?: string[];
  clearanceLevel?: number;
  rbacRoleTitle?: string;
}

export interface ClubMemberRecord {
  memberId: string;
  clubId: string;
  clubName: string;
  name: string;
  email: string;
  major?: string;
  role: 'President / Co-Chair' | 'Vice President' | 'Treasurer' | 'Secretary' | 'Social Media Lead' | 'Active Member' | 'Faculty Advisor';
  joinedDate?: string;
  status: 'Active' | 'Alumni' | 'Pending';
}

export interface JoinClubRequest {
  id: string;
  clubId: string;
  clubName: string;
  studentName: string;
  studentEmail: string;
  major: string;
  interestReason: string;
  submittedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface BudgetRequest {
  id: string;
  clubId: string;
  clubName: string;
  submittedBy: string;
  submitterEmail: string;
  title: string;
  amount: number;
  category: 'Event Supplies & Refreshments' | 'Guest Speaker Honorarium' | 'Software & Compute Licenses' | 'Marketing & Merchandise' | 'Conference & Competition Travel';
  justification: string;
  intendedEventDate?: string;
  submittedAt: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected';
  adminDecisionNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface CollaborationRequest {
  id: string;
  initiatingClubId: string;
  initiatingClubName: string;
  targetClubId: string;
  targetClubName: string;
  submittedBy: string;
  submitterEmail: string;
  eventTitle: string;
  proposedDate: string;
  proposedFormat: 'Virtual (Zoom)' | 'In-Person (Manhattan Campus)' | 'Hybrid';
  pitchDescription: string;
  expectedAttendees: number;
  submittedAt: string;
  status: 'Pending' | 'Accepted' | 'Declined';
  responseNotes?: string;
  respondedBy?: string;
  respondedAt?: string;
}

// Preloaded Institutional Personas for 3 Access Layers
const INITIAL_MEMBERS: ClubMemberRecord[] = [
  // AI Club Verified Executive Board
  {
    memberId: 'mem-ai-001',
    clubId: 'club-ai',
    clubName: 'AI Club',
    name: 'Abdul Rahman',
    email: 'ABDUL.RAHMAN45@stu-mail.sps.cuny.edu',
    role: 'President / Co-Chair',
    status: 'Active',
  },
  {
    memberId: 'mem-ai-002',
    clubId: 'club-ai',
    clubName: 'AI Club',
    name: 'Mehreen Gillani',
    email: 'MEHREEN.GILLANI42@stu-mail.sps.cuny.edu',
    role: 'Secretary',
    status: 'Active',
  },
  {
    memberId: 'mem-ai-003',
    clubId: 'club-ai',
    clubName: 'AI Club',
    name: 'Alina Repin',
    email: 'alina.repin79@login.cuny.edu',
    role: 'Treasurer',
    status: 'Active',
  },

  // MSA Verified Executive Board
  {
    memberId: 'mem-msa-001',
    clubId: 'club-msa',
    clubName: 'Muslim Students Association (MSA)',
    name: 'Abdul Rahman',
    email: 'ABDUL.RAHMAN45@stu-mail.sps.cuny.edu',
    role: 'President / Co-Chair',
    status: 'Active',
  },
  {
    memberId: 'mem-msa-002',
    clubId: 'club-msa',
    clubName: 'Muslim Students Association (MSA)',
    name: 'Vasilah Siddiqui',
    email: 'Vasilah.Siddiqui42@login.cuny.edu',
    role: 'Vice President',
    status: 'Active',
  },
  {
    memberId: 'mem-msa-003',
    clubId: 'club-msa',
    clubName: 'Muslim Students Association (MSA)',
    name: 'Sarosh Karim',
    email: 'SAROSH.KARIM45@login.cuny.edu',
    role: 'Secretary',
    status: 'Active',
  },
  {
    memberId: 'mem-msa-004',
    clubId: 'club-msa',
    clubName: 'Muslim Students Association (MSA)',
    name: 'Mehreen Gillani',
    email: 'MEHREEN.GILLANI42@stu-mail.sps.cuny.edu',
    role: 'Treasurer',
    status: 'Active',
  },
  {
    memberId: 'mem-msa-005',
    clubId: 'club-msa',
    clubName: 'Muslim Students Association (MSA)',
    name: 'Asma Essaedi',
    email: 'ASMA.ESSAEDI89@stu-mail.sps.cuny.edu',
    role: 'Social Media Lead',
    status: 'Active',
  },
];

// Clean queues: Start fresh without fabricated dummy requests
const STORAGE_KEYS = {
  MEMBERS: 'cuny_hub_members_v9',
};

class EcosystemStore {
  private currentUser: EcosystemUser | null = null;
  private members: ClubMemberRecord[] = INITIAL_MEMBERS;
  private joinRequests: JoinClubRequest[] = [];
  private budgetRequests: BudgetRequest[] = [];
  private collabRequests: CollaborationRequest[] = [];
  private listeners: Set<() => void> = new Set();
  private realtimeUnsubscribe: (() => void) | null = null;
  private isSyncingWithCloud = false;
  private syncRevision = 0;

  constructor() {
    this.loadFromStorage();
    if (typeof window !== 'undefined' && isSupabaseConfigured) {
      this.initSupabaseSync();
    }
  }

  public isCloudSyncActive(): boolean {
    return isSupabaseConfigured;
  }

  public getIsSyncing(): boolean {
    return this.isSyncingWithCloud;
  }

  private async initSupabaseSync() {
    await this.syncFromSupabase();

    if (this.realtimeUnsubscribe) {
      this.realtimeUnsubscribe();
    }

    this.realtimeUnsubscribe = subscribeToRealtimeEcosystem((table, eventType, payload) => {
      console.log(`[Supabase Realtime] Change on ${table} (${eventType}):`, payload);
      this.syncFromSupabase();
    });
  }

  public async syncFromSupabase() {
    if (!isSupabaseConfigured) return;
    const revision = ++this.syncRevision;
    const canReview = this.currentUser?.roleLayer === 'LEADER' || this.currentUser?.roleLayer === 'ADMIN';
    this.isSyncingWithCloud = true;
    this.notify();

    try {
      const [remoteJoins, remoteBudgets, remoteCollabs, remoteMembers] = await Promise.all([
        canReview ? fetchJoinRequestsFromSupabase() : [],
        canReview ? fetchBudgetRequestsFromSupabase() : [],
        canReview ? fetchCollabRequestsFromSupabase() : [],
        fetchMembersFromSupabase(),
      ]);

      if (revision !== this.syncRevision) return;

      if (remoteJoins) {
        this.joinRequests = remoteJoins;
      }
      if (remoteBudgets) {
        this.budgetRequests = remoteBudgets;
      }
      if (remoteCollabs) {
        this.collabRequests = remoteCollabs;
      }
      if (remoteMembers && remoteMembers.length > 0) {
        this.members = remoteMembers;
      }

      this.saveToStorage();
    } catch (err) {
      console.warn('[Supabase Sync] Error during background synchronization:', err);
    } finally {
      if (revision === this.syncRevision) {
        this.isSyncingWithCloud = false;
        this.notify();
      }
    }
  }

  private loadFromStorage() {
    if (typeof window === 'undefined') return;
    try {
      for (const key of [
        'cuny_sso_pending_user',
        'cuny_hub_current_user_v9',
        'cuny_hub_join_requests_v9',
        'cuny_hub_budget_requests_v9',
        'cuny_hub_collab_requests_v9',
      ]) localStorage.removeItem(key);

      const savedMembers = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      if (savedMembers) this.members = JSON.parse(savedMembers);
    } catch (e) {
      console.warn('Failed to load ecosystem data from localStorage', e);
    }
  }

  private saveToStorage() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(this.members));
    } catch (e) {
      console.warn('Failed to save ecosystem data to localStorage', e);
    }
    this.notify();
  }

  private notify() {
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        console.error(err);
      }
    });
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // Auth & Session
  public setCurrentUser(user: EcosystemUser | null) {
    const previous = this.currentUser;
    this.currentUser = user;
    if (
      previous?.userId === user?.userId &&
      previous?.roleLayer === user?.roleLayer &&
      previous?.leaderClubIds?.join() === user?.leaderClubIds?.join()
    ) return;

    ++this.syncRevision;
    this.joinRequests = [];
    this.budgetRequests = [];
    this.collabRequests = [];
    this.notify();
    void this.syncFromSupabase();
  }

  // Members & Rosters
  public getMembers(clubId?: string): ClubMemberRecord[] {
    if (clubId) {
      return this.members.filter((m) => m.clubId === clubId);
    }
    return this.members;
  }

  public getClubMembershipCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    this.members.forEach((m) => {
      counts[m.clubId] = (counts[m.clubId] || 0) + 1;
    });
    return counts;
  }

  // Student -> Club Join Requests
  public getJoinRequests(clubId?: string): JoinClubRequest[] {
    if (clubId) {
      return this.joinRequests.filter((r) => r.clubId === clubId);
    }
    return this.joinRequests;
  }

  public submitJoinRequest(req: Omit<JoinClubRequest, 'id' | 'submittedAt' | 'status'>): JoinClubRequest {
    const newReq: JoinClubRequest = {
      ...req,
      id: `req-join-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      status: 'Pending',
    };
    this.joinRequests = [newReq, ...this.joinRequests];
    this.saveToStorage();
    if (isSupabaseConfigured) {
      saveJoinRequestToSupabase(newReq);
    }
    return newReq;
  }

  public reviewJoinRequest(id: string, status: 'Approved' | 'Rejected', reviewerName: string) {
    let targetUpdated: JoinClubRequest | undefined;
    let newlyCreatedMember: ClubMemberRecord | undefined;

    this.joinRequests = this.joinRequests.map((r) => {
      if (r.id === id) {
        targetUpdated = {
          ...r,
          status,
          reviewedBy: reviewerName,
          reviewedAt: new Date().toISOString(),
        };
        return targetUpdated;
      }
      return r;
    });

    // If approved, automatically add student to Club Members roster!
    if (status === 'Approved') {
      const targetReq = this.joinRequests.find((r) => r.id === id);
      if (targetReq && !this.members.some((m) => m.email.toLowerCase() === targetReq.studentEmail.toLowerCase() && m.clubId === targetReq.clubId)) {
        newlyCreatedMember = {
          memberId: `mem-${Date.now()}`,
          clubId: targetReq.clubId,
          clubName: targetReq.clubName,
          name: targetReq.studentName,
          email: targetReq.studentEmail,
          major: targetReq.major,
          role: 'Active Member',
          joinedDate: new Date().toISOString().split('T')[0],
          status: 'Active',
        };
        this.members = [...this.members, newlyCreatedMember];
      }
    }

    this.saveToStorage();

    if (isSupabaseConfigured) {
      if (targetUpdated) saveJoinRequestToSupabase(targetUpdated, true);
      if (newlyCreatedMember) insertMemberToSupabase(newlyCreatedMember);
    }
  }

  // Club Leader -> Admin Budget Requests
  public getBudgetRequests(clubId?: string): BudgetRequest[] {
    if (clubId) {
      return this.budgetRequests.filter((b) => b.clubId === clubId);
    }
    return this.budgetRequests;
  }

  public submitBudgetRequest(req: Omit<BudgetRequest, 'id' | 'submittedAt' | 'status'>): BudgetRequest {
    const newReq: BudgetRequest = {
      ...req,
      id: `bgt-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      status: 'Submitted',
    };
    this.budgetRequests = [newReq, ...this.budgetRequests];
    this.saveToStorage();
    if (isSupabaseConfigured) {
      saveBudgetRequestToSupabase(newReq);
    }
    return newReq;
  }

  public reviewBudgetRequest(
    id: string,
    status: 'Approved' | 'Rejected' | 'Under Review',
    reviewerName: string,
    adminNotes?: string
  ) {
    let targetUpdated: BudgetRequest | undefined;

    this.budgetRequests = this.budgetRequests.map((b) => {
      if (b.id === id) {
        targetUpdated = {
          ...b,
          status,
          adminDecisionNotes: adminNotes ?? b.adminDecisionNotes,
          reviewedBy: reviewerName,
          reviewedAt: new Date().toISOString(),
        };
        return targetUpdated;
      }
      return b;
    });
    this.saveToStorage();

    if (isSupabaseConfigured && targetUpdated) {
      saveBudgetRequestToSupabase(targetUpdated, true);
    }
  }

  // Club Leader -> Other Clubs Collaboration Requests
  public getCollaborationRequests(clubId?: string): CollaborationRequest[] {
    if (clubId) {
      return this.collabRequests.filter(
        (c) => c.initiatingClubId === clubId || c.targetClubId === clubId
      );
    }
    return this.collabRequests;
  }

  public submitCollaborationRequest(
    req: Omit<CollaborationRequest, 'id' | 'submittedAt' | 'status'>
  ): CollaborationRequest {
    const newReq: CollaborationRequest = {
      ...req,
      id: `collab-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      status: 'Pending',
    };
    this.collabRequests = [newReq, ...this.collabRequests];
    this.saveToStorage();
    if (isSupabaseConfigured) {
      saveCollabRequestToSupabase(newReq);
    }
    return newReq;
  }

  public reviewCollaborationRequest(
    id: string,
    status: 'Accepted' | 'Declined',
    responderName: string,
    responseNotes?: string
  ) {
    let targetUpdated: CollaborationRequest | undefined;

    this.collabRequests = this.collabRequests.map((c) => {
      if (c.id === id) {
        targetUpdated = {
          ...c,
          status,
          responseNotes: responseNotes ?? c.responseNotes,
          respondedBy: responderName,
          respondedAt: new Date().toISOString(),
        };
        return targetUpdated;
      }
      return c;
    });
    this.saveToStorage();

    if (isSupabaseConfigured && targetUpdated) {
      saveCollabRequestToSupabase(targetUpdated, true);
    }
  }

  // Export Roster Data for CUNY Central Reporting
  public exportMembersCsv(clubId?: string): string {
    const records = this.getMembers(clubId);
    const headers = ['Member ID', 'Club ID', 'Club Name', 'Full Name', 'CUNY Email', 'Officer / Member Role', 'Status'];
    const rows = records.map((r) => [
      r.memberId,
      r.clubId,
      `"${r.clubName.replace(/"/g, '""')}"`,
      `"${r.name.replace(/"/g, '""')}"`,
      r.email,
      `"${r.role}"`,
      r.status,
    ]);
    return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  }

  public exportEmailsText(clubId?: string): string {
    const records = this.getMembers(clubId);
    return Array.from(new Set(records.map((r) => r.email))).join('; ');
  }
}

export const ecosystemStore = new EcosystemStore();
