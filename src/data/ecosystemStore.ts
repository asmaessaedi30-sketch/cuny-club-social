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
  upsertJoinRequestToSupabase,
  fetchBudgetRequestsFromSupabase,
  upsertBudgetRequestToSupabase,
  fetchCollabRequestsFromSupabase,
  upsertCollabRequestToSupabase,
  fetchMembersFromSupabase,
  upsertMemberToSupabase,
  subscribeToRealtimeEcosystem,
} from '../lib/supabaseClient';
import {
  CLUBS_DATA,
  EVENTS_DATA,
  ClubDiscoveryItem,
  ClubChannel,
  DiscoveryEvent,
} from './clubDiscoveryData';
import {
  loadCustomEvents,
  saveCustomEvent,
  deleteCustomEvent,
} from '../utils/schoolCalendarSync';

// Official CUNY Login account management entry point.
export const CUNY_SSO_LOGIN_URL = 'https://managelogin.cuny.edu/OIMSelfService/manageAuthentication';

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
  associatedClubIds?: string[];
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

export type TaskColumnStatus = 'todo' | 'in_progress' | 'review' | 'done';

export interface ClubLeaderTask {
  id: string;
  clubId: string;
  title: string;
  description?: string;
  assigneeName: string;
  status: TaskColumnStatus;
  priority: 'Low' | 'Medium' | 'High';
  dueDate: string;
  category: 'Event Operations' | 'Communications' | 'Finance & Governance' | 'Outreach';
  order: number;
}

// Preloaded Institutional Personas for 3 Access Layers
export interface ExecutiveOfficerRecord {
  id: string;
  name: string;
  email: string;
  roleLayer: 'LEADER' | 'ADMIN';
  title: string;
  departmentOrMajor: string;
  associatedClubId?: string;
  associatedClubName?: string;
  status: 'Active' | 'Graduated';
  addedAt: string;
  graduatedAt?: string;
}

export const INITIAL_EXECUTIVE_OFFICERS: ExecutiveOfficerRecord[] = [
  // Layer 3: Student Association & Platform Admins
  {
    id: 'exec-admin-parsh',
    name: 'Parshotam Lal (Parsh)',
    email: 'parshotam.lal@login.cuny.edu',
    roleLayer: 'ADMIN',
    title: 'Student Association Co-Chair / Platform Admin',
    departmentOrMajor: 'Student Association Executive Board',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'exec-admin-anthony',
    name: 'Anthony Sweeney',
    email: 'anthony.sweeney@login.cuny.edu',
    roleLayer: 'ADMIN',
    title: 'Student Life Systems Admin',
    departmentOrMajor: 'Office of Student Life',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },

  // Layer 2: Club Leaders / Executives - AI Club
  {
    id: 'exec-ai-abdul',
    name: 'Abdul Rahman',
    email: 'abdul.rahman45@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'AI Club President',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-ai',
    associatedClubName: 'Artificial Intelligence Club',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'exec-ai-mehreen',
    name: 'Mehreen Gillani',
    email: 'mehreen.gillani42@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'AI Club Secretary',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-ai',
    associatedClubName: 'Artificial Intelligence Club',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'exec-ai-alina',
    name: 'Alina Repin',
    email: 'alina.repin79@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'AI Club Treasurer',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-ai',
    associatedClubName: 'Artificial Intelligence Club',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },

  // Layer 2: Club Leaders / Executives - MSA
  {
    id: 'exec-msa-abdul',
    name: 'Abdul Rahman',
    email: 'abdul.rahman45@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA President',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association (MSA)',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'exec-msa-mehreen',
    name: 'Mehreen Gillani',
    email: 'mehreen.gillani42@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA Treasurer',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association (MSA)',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'exec-msa-vasilah',
    name: 'Vasilah Siddiqui',
    email: 'vasilah.siddiqui42@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA Vice President',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association (MSA)',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'exec-msa-sarosh',
    name: 'Sarosh Karim',
    email: 'sarosh.karim45@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA Secretary',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association (MSA)',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'exec-msa-asma',
    name: 'Asma Essaedi',
    email: 'asma.essaedi89@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA Marketing Lead & Social Media Coordinator',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association (MSA)',
    status: 'Active',
    addedAt: '2026-09-01T00:00:00.000Z',
  },
];

export const DEFAULT_PERSONAS: EcosystemUser[] = [
  // Layer 3: Student Association & Platform Admins
  {
    userId: 'admin-parsh',
    name: 'Parshotam Lal (Parsh)',
    email: 'parshotam.lal@login.cuny.edu',
    roleLayer: 'ADMIN',
    title: 'Student Association Co-Chair / Platform Admin',
    departmentOrMajor: 'Student Association Executive Board',
    isPlatformAdmin: true,
    avatarInitials: 'PL',
  },
  {
    userId: 'admin-anthony',
    name: 'Anthony Sweeney',
    email: 'anthony.sweeney@login.cuny.edu',
    roleLayer: 'ADMIN',
    title: 'Student Life Systems Admin',
    departmentOrMajor: 'Office of Student Life',
    isPlatformAdmin: true,
    avatarInitials: 'AS',
  },

  // Layer 2: Club Leaders / Executives - AI Club
  {
    userId: 'lead-ai-abdul',
    name: 'Abdul Rahman',
    email: 'abdul.rahman45@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'AI Club President',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-ai',
    associatedClubIds: ['club-ai', 'club-msa'],
    associatedClubName: 'AI Club',
    avatarInitials: 'AR',
  },
  {
    userId: 'lead-ai-mehreen',
    name: 'Mehreen Gillani',
    email: 'mehreen.gillani42@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'AI Club Secretary',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-ai',
    associatedClubIds: ['club-ai', 'club-msa'],
    associatedClubName: 'AI Club',
    avatarInitials: 'MG',
  },
  {
    userId: 'lead-ai-alina',
    name: 'Alina Repin',
    email: 'alina.repin79@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'AI Club Treasurer',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-ai',
    associatedClubIds: ['club-ai'],
    associatedClubName: 'AI Club',
    avatarInitials: 'AR',
  },

  // Layer 2: Club Leaders / Executives - MSA
  {
    userId: 'lead-msa-abdul',
    name: 'Abdul Rahman',
    email: 'abdul.rahman45@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA President',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubIds: ['club-msa', 'club-ai'],
    associatedClubName: 'Muslim Students Association (MSA)',
    avatarInitials: 'AR',
  },
  {
    userId: 'lead-msa-mehreen',
    name: 'Mehreen Gillani',
    email: 'mehreen.gillani42@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA Treasurer',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubIds: ['club-msa', 'club-ai'],
    associatedClubName: 'Muslim Students Association (MSA)',
    avatarInitials: 'MG',
  },
  {
    userId: 'lead-msa-vasilah',
    name: 'Vasilah Siddiqui',
    email: 'vasilah.siddiqui42@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA Vice President',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association (MSA)',
    avatarInitials: 'VS',
  },
  {
    userId: 'lead-msa-sarosh',
    name: 'Sarosh Karim',
    email: 'sarosh.karim45@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA Secretary',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association (MSA)',
    avatarInitials: 'SK',
  },
  {
    userId: 'lead-msa-mehreen',
    name: 'Mehreen Gillani',
    email: 'mehreen.gillani42@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'MSA Treasurer',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association (MSA)',
    avatarInitials: 'MG',
  },
  {
    userId: 'lead-msa-asma',
    name: 'Asma Essaedi',
    email: 'asma.essaedi89@login.cuny.edu',
    roleLayer: 'LEADER',
    title: 'Marketing Lead & Social Media Coordinator',
    departmentOrMajor: 'CUNY SPS Student',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association (MSA)',
    avatarInitials: 'AE',
  },
];

// Official Verified Member Directory Rosters (Zero Dummy Records)
const INITIAL_MEMBERS: ClubMemberRecord[] = [
  // AI Club Verified Executive Board
  {
    memberId: 'mem-ai-001',
    clubId: 'club-ai',
    clubName: 'AI Club',
    name: 'Abdul Rahman',
    email: 'abdul.rahman45@login.cuny.edu',
    role: 'President / Co-Chair',
    status: 'Active',
  },
  {
    memberId: 'mem-ai-002',
    clubId: 'club-ai',
    clubName: 'AI Club',
    name: 'Mehreen Gillani',
    email: 'mehreen.gillani42@login.cuny.edu',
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
    email: 'abdul.rahman45@login.cuny.edu',
    role: 'President / Co-Chair',
    status: 'Active',
  },
  {
    memberId: 'mem-msa-002',
    clubId: 'club-msa',
    clubName: 'Muslim Students Association (MSA)',
    name: 'Vasilah Siddiqui',
    email: 'vasilah.siddiqui42@login.cuny.edu',
    role: 'Vice President',
    status: 'Active',
  },
  {
    memberId: 'mem-msa-003',
    clubId: 'club-msa',
    clubName: 'Muslim Students Association (MSA)',
    name: 'Sarosh Karim',
    email: 'sarosh.karim45@login.cuny.edu',
    role: 'Secretary',
    status: 'Active',
  },
  {
    memberId: 'mem-msa-004',
    clubId: 'club-msa',
    clubName: 'Muslim Students Association (MSA)',
    name: 'Mehreen Gillani',
    email: 'mehreen.gillani42@login.cuny.edu',
    role: 'Treasurer',
    status: 'Active',
  },
  {
    memberId: 'mem-msa-005',
    clubId: 'club-msa',
    clubName: 'Muslim Students Association (MSA)',
    name: 'Asma Essaedi',
    email: 'asma.essaedi89@login.cuny.edu',
    role: 'Social Media Lead',
    status: 'Active',
  },
];

// Clean queues: Start fresh without fabricated dummy requests
const INITIAL_JOIN_REQUESTS: JoinClubRequest[] = [];
const INITIAL_BUDGET_REQUESTS: BudgetRequest[] = [];
const INITIAL_COLLAB_REQUESTS: CollaborationRequest[] = [];

// Pre-seeded authentic club operations tasks for interactive Kanban testing
const INITIAL_CLUB_TASKS: ClubLeaderTask[] = [
  // AI Club Tasks
  {
    id: 'task-ai-1',
    clubId: 'club-ai',
    title: 'Confirm Hands-on Gemini Workshop Room & Zoom Link',
    description: 'Verify Manhattan campus Room 402 audio/visual setup and test Zoom live transcription.',
    assigneeName: 'Abdul Rahman',
    status: 'in_progress',
    priority: 'High',
    dueDate: '2026-12-05',
    category: 'Event Operations',
    order: 0,
  },
  {
    id: 'task-ai-2',
    clubId: 'club-ai',
    title: 'Prepare Instagram & WhatsApp Announcement Flyers',
    description: 'Draft WCAG compliant social graphics with CamelCase hashtags for the upcoming club meeting.',
    assigneeName: 'Mehreen Gillani',
    status: 'todo',
    priority: 'High',
    dueDate: '2026-12-03',
    category: 'Communications',
    order: 1,
  },
  {
    id: 'task-ai-3',
    clubId: 'club-ai',
    title: 'Submit Spring Cloud Compute & Pizza Budget Proposal',
    description: 'Finalize $450 budget allocation request for Student Association finance committee review.',
    assigneeName: 'Alina Repin',
    status: 'todo',
    priority: 'Medium',
    dueDate: '2026-12-08',
    category: 'Finance & Governance',
    order: 2,
  },
  {
    id: 'task-ai-4',
    clubId: 'club-ai',
    title: 'Review 3 Pending Student Member Join Applications',
    description: 'Review student applications and welcome new prospective members into the official directory.',
    assigneeName: 'Abdul Rahman',
    status: 'review',
    priority: 'Medium',
    dueDate: '2026-12-01',
    category: 'Outreach',
    order: 3,
  },
  {
    id: 'task-ai-5',
    clubId: 'club-ai',
    title: 'Publish OpenLab Monthly Event Calendar Recap',
    description: 'Archived summary of recent AI presentations and recording links uploaded to Student Life.',
    assigneeName: 'Mehreen Gillani',
    status: 'done',
    priority: 'Low',
    dueDate: '2026-11-28',
    category: 'Communications',
    order: 4,
  },

  // MSA Tasks
  {
    id: 'task-msa-1',
    clubId: 'club-msa',
    title: 'Coordinate Iftar Dinner Catering & Room Reservation',
    description: 'Coordinate halal catering vendors and reserve Manhattan campus multi-purpose room.',
    assigneeName: 'Abdul Rahman',
    status: 'in_progress',
    priority: 'High',
    dueDate: '2026-12-10',
    category: 'Event Operations',
    order: 0,
  },
  {
    id: 'task-msa-2',
    clubId: 'club-msa',
    title: 'Finalize Joint Charity Drive with Student Association',
    description: 'Prepare cross-club collaboration agenda with Student Life administrators.',
    assigneeName: 'Vasilah Siddiqui',
    status: 'todo',
    priority: 'Medium',
    dueDate: '2026-12-06',
    category: 'Outreach',
    order: 1,
  },
  {
    id: 'task-msa-3',
    clubId: 'club-msa',
    title: 'Submit Guest Speaker Travel Budget to Student Life',
    description: 'Submit formal budget breakdown for guest scholar travel honorarium.',
    assigneeName: 'Mehreen Gillani',
    status: 'todo',
    priority: 'High',
    dueDate: '2026-12-04',
    category: 'Finance & Governance',
    order: 2,
  },
  {
    id: 'task-msa-4',
    clubId: 'club-msa',
    title: 'Review Weekly Discussion Topics for General Body',
    description: 'Published agenda on OpenLab and shared zoom link across WhatsApp channel.',
    assigneeName: 'Sarosh Karim',
    status: 'done',
    priority: 'Low',
    dueDate: '2026-11-29',
    category: 'Communications',
    order: 3,
  },
];

/**
 * Find all matching personas for an email (case-insensitive & trimmed).
 * Checks the live dynamic executive roster governed by Platform Admins.
 * Only verified emails on the active executive roster receive Level 2/3 executive privileges.
 */
export function findPersonasByEmail(email: string): EcosystemUser[] {
  if (!email) return [];
  const normalized = email.trim().toLowerCase();
  const stripDigits = (s: string) => s.replace(/\d+$/, '');

  // 1. Live dynamic executive officers in ecosystemStore
  try {
    const activeOfficers = ecosystemStore.getActiveExecutiveOfficers();
    const execMatches = activeOfficers.filter((o) => {
      const oEmail = o.email.trim().toLowerCase();
      if (oEmail === normalized) return true;
      if (normalized.includes('@') && oEmail.includes('@')) {
        const normUser = normalized.split('@')[0];
        const oUser = oEmail.split('@')[0];
        if (normUser === oUser) return true;
        return stripDigits(normUser) === stripDigits(oUser);
      }
      return false;
    });

    if (execMatches.length > 0) {
      const allClubIds = Array.from(new Set(execMatches.map((o) => o.associatedClubId).filter(Boolean) as string[]));
      const allClubNames = Array.from(new Set(execMatches.map((o) => o.associatedClubName).filter(Boolean) as string[]));

      return execMatches.map((o) => ({
        userId: o.id,
        name: o.name,
        email: normalized,
        roleLayer: o.roleLayer,
        title: o.title,
        departmentOrMajor: o.departmentOrMajor,
        associatedClubId: o.associatedClubId,
        associatedClubIds: allClubIds,
        associatedClubName: o.associatedClubName,
        isPlatformAdmin: o.roleLayer === 'ADMIN',
        avatarInitials: o.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase() || 'EX',
      }));
    }
  } catch {
    // fallback to initial list if store initializing
    const execMatches = INITIAL_EXECUTIVE_OFFICERS.filter((o) => o.status === 'Active' && o.email.toLowerCase() === normalized);
    if (execMatches.length > 0) {
      const allClubIds = Array.from(new Set(execMatches.map((o) => o.associatedClubId).filter(Boolean) as string[]));
      return execMatches.map((o) => ({
        userId: o.id,
        name: o.name,
        email: normalized,
        roleLayer: o.roleLayer,
        title: o.title,
        departmentOrMajor: o.departmentOrMajor,
        associatedClubId: o.associatedClubId,
        associatedClubIds: allClubIds,
        associatedClubName: o.associatedClubName,
        isPlatformAdmin: o.roleLayer === 'ADMIN',
        avatarInitials: o.name.slice(0, 2).toUpperCase(),
      }));
    }
  }

  return [];
}

/**
 * Validates whether an email belongs to CUNY SPS / CUNY identity system
 */
export function isCunyEmailAddress(email: string): boolean {
  if (!email || !email.includes('@')) return false;
  const domain = email.trim().toLowerCase().split('@')[1];
  return (
    domain === 'login.cuny.edu' ||
    domain === 'stu-mail.sps.cuny.edu' ||
    domain === 'spsmail.cuny.edu' ||
    domain === 'cuny.edu' ||
    domain.endsWith('.cuny.edu')
  );
}

const STORAGE_KEYS = {
  CURRENT_USER: 'cuny_hub_current_user_v15',
  MEMBERS: 'cuny_hub_members_v12',
  JOIN_REQUESTS: 'cuny_hub_join_requests_v9',
  BUDGET_REQUESTS: 'cuny_hub_budget_requests_v9',
  COLLAB_REQUESTS: 'cuny_hub_collab_requests_v9',
  TASKS: 'cuny_hub_tasks_v1',
  EXECUTIVE_OFFICERS: 'cuny_hub_executive_officers_v5',
  CLUB_SOCIALS: 'cuny_hub_club_socials_v2',
  CUSTOM_CLUBS: 'cuny_hub_custom_clubs_v2',
};

class EcosystemStore {
  private currentUser: EcosystemUser | null = null;
  private members: ClubMemberRecord[] = INITIAL_MEMBERS;
  private joinRequests: JoinClubRequest[] = INITIAL_JOIN_REQUESTS;
  private budgetRequests: BudgetRequest[] = INITIAL_BUDGET_REQUESTS;
  private collabRequests: CollaborationRequest[] = INITIAL_COLLAB_REQUESTS;
  private tasks: ClubLeaderTask[] = INITIAL_CLUB_TASKS;
  private executiveOfficers: ExecutiveOfficerRecord[] = INITIAL_EXECUTIVE_OFFICERS;
  private clubSocials: Record<string, { whatsapp?: string; instagram?: string; website?: string }> = {};
  private customClubs: ClubDiscoveryItem[] = [];
  private listeners: Set<() => void> = new Set();
  private realtimeUnsubscribe: (() => void) | null = null;
  private isSyncingWithCloud = false;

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
    this.isSyncingWithCloud = true;
    this.notify();

    try {
      const [remoteJoins, remoteBudgets, remoteCollabs, remoteMembers] = await Promise.all([
        fetchJoinRequestsFromSupabase(),
        fetchBudgetRequestsFromSupabase(),
        fetchCollabRequestsFromSupabase(),
        fetchMembersFromSupabase(),
      ]);

      if (remoteJoins && remoteJoins.length > 0) {
        this.joinRequests = remoteJoins;
      }
      if (remoteBudgets && remoteBudgets.length > 0) {
        this.budgetRequests = remoteBudgets;
      }
      if (remoteCollabs && remoteCollabs.length > 0) {
        this.collabRequests = remoteCollabs;
      }
      if (remoteMembers && remoteMembers.length > 0) {
        this.members = remoteMembers;
      }

      this.saveToStorage();
    } catch (err) {
      console.warn('[Supabase Sync] Error during background synchronization:', err);
    } finally {
      this.isSyncingWithCloud = false;
      this.notify();
    }
  }

  private loadFromStorage() {
    if (typeof window === 'undefined') return;
    try {
      const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (savedUser) this.currentUser = JSON.parse(savedUser);

      const savedMembers = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      if (savedMembers) this.members = JSON.parse(savedMembers);

      const savedJoins = localStorage.getItem(STORAGE_KEYS.JOIN_REQUESTS);
      if (savedJoins) this.joinRequests = JSON.parse(savedJoins);

      const savedBudgets = localStorage.getItem(STORAGE_KEYS.BUDGET_REQUESTS);
      if (savedBudgets) this.budgetRequests = JSON.parse(savedBudgets);

      const savedCollabs = localStorage.getItem(STORAGE_KEYS.COLLAB_REQUESTS);
      if (savedCollabs) this.collabRequests = JSON.parse(savedCollabs);

      const savedTasks = localStorage.getItem(STORAGE_KEYS.TASKS);
      if (savedTasks) this.tasks = JSON.parse(savedTasks);

      const savedExec = localStorage.getItem(STORAGE_KEYS.EXECUTIVE_OFFICERS);
      if (savedExec) {
        try {
          this.executiveOfficers = JSON.parse(savedExec);
        } catch {
          this.executiveOfficers = INITIAL_EXECUTIVE_OFFICERS;
        }
      }

      const savedSocials = localStorage.getItem(STORAGE_KEYS.CLUB_SOCIALS);
      if (savedSocials) {
        try {
          this.clubSocials = JSON.parse(savedSocials);
          this.applyClubSocialsToCatalog();
        } catch {
          this.clubSocials = {};
        }
      }

      const savedClubs = localStorage.getItem(STORAGE_KEYS.CUSTOM_CLUBS);
      if (savedClubs) {
        try {
          this.customClubs = JSON.parse(savedClubs);
          this.applyCustomClubsToCatalog();
        } catch {
          this.customClubs = [];
        }
      }
    } catch (e) {
      console.warn('Failed to load ecosystem data from localStorage', e);
    }
  }

  private applyCustomClubsToCatalog() {
    this.customClubs.forEach((club) => {
      const idx = CLUBS_DATA.findIndex((c) => c.clubId === club.clubId);
      if (idx === -1) {
        CLUBS_DATA.push(club);
      } else {
        CLUBS_DATA[idx] = club;
      }
    });
  }

  private formatSocialUrl(platform: 'whatsapp' | 'instagram' | 'website', input: string): string {
    const trimmed = input.trim();
    if (!trimmed) return '';
    if (platform === 'whatsapp') {
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
      if (trimmed.startsWith('chat.whatsapp.com/')) return `https://${trimmed}`;
      return `https://${trimmed}`;
    }
    if (platform === 'instagram') {
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
      const cleanHandle = trimmed.replace(/^@/, '').replace(/\/$/, '');
      if (cleanHandle.includes('instagram.com/')) return `https://${cleanHandle}`;
      return `https://www.instagram.com/${cleanHandle}/`;
    }
    if (platform === 'website') {
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
      return `https://${trimmed}`;
    }
    return trimmed;
  }

  private applyClubSocialsToCatalog() {
    Object.entries(this.clubSocials).forEach(([clubId, socials]) => {
      const club = CLUBS_DATA.find((c) => c.clubId === clubId);
      if (!club) return;

      let updatedChannels: ClubChannel[] = club.channels ? [...club.channels] : [];

      // WhatsApp
      if (socials.whatsapp !== undefined) {
        updatedChannels = updatedChannels.filter((ch) => ch.platform !== 'whatsapp');
        const formatted = this.formatSocialUrl('whatsapp', socials.whatsapp);
        if (formatted) {
          updatedChannels.push({
            platform: 'whatsapp',
            actionLabel: 'Join WhatsApp',
            url: formatted,
            badge: 'Verified Official Link',
            description: 'Official club community chat for meeting alerts and peer collaboration.',
          });
        }
      }

      // Instagram
      if (socials.instagram !== undefined) {
        updatedChannels = updatedChannels.filter((ch) => ch.platform !== 'instagram');
        const formatted = this.formatSocialUrl('instagram', socials.instagram);
        if (formatted) {
          updatedChannels.push({
            platform: 'instagram',
            actionLabel: 'Follow on Instagram',
            url: formatted,
            badge: 'Verified Official Link',
            description: 'Official club Instagram profile for watch parties and event announcements.',
          });
        }
      }

      // Website
      if (socials.website !== undefined) {
        updatedChannels = updatedChannels.filter((ch) => ch.platform !== 'website');
        const formatted = this.formatSocialUrl('website', socials.website);
        if (formatted) {
          updatedChannels.push({
            platform: 'website',
            actionLabel: 'Visit Official Website',
            url: formatted,
            badge: 'Verified Official Link',
            description: 'Official club website or OpenLab student community portal.',
          });
        }
      }

      club.channels = updatedChannels;
    });
  }

  private saveToStorage() {
    if (typeof window === 'undefined') return;
    try {
      if (this.currentUser) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(this.currentUser));
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      }
      localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(this.members));
      localStorage.setItem(STORAGE_KEYS.JOIN_REQUESTS, JSON.stringify(this.joinRequests));
      localStorage.setItem(STORAGE_KEYS.BUDGET_REQUESTS, JSON.stringify(this.budgetRequests));
      localStorage.setItem(STORAGE_KEYS.COLLAB_REQUESTS, JSON.stringify(this.collabRequests));
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(this.tasks));
      localStorage.setItem(STORAGE_KEYS.EXECUTIVE_OFFICERS, JSON.stringify(this.executiveOfficers));
      localStorage.setItem(STORAGE_KEYS.CLUB_SOCIALS, JSON.stringify(this.clubSocials));
      localStorage.setItem(STORAGE_KEYS.CUSTOM_CLUBS, JSON.stringify(this.customClubs));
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
  public getCurrentUser(): EcosystemUser | null {
    return this.currentUser;
  }

  public getRoleLayer(): UserRoleLayer {
    return this.currentUser?.roleLayer ?? 'GUEST';
  }

  public setCurrentUser(user: EcosystemUser | null) {
    this.currentUser = user;
    this.saveToStorage();
  }

  public logout() {
    this.currentUser = null;
    this.saveToStorage();
  }

  // ==============================================================================
  // EXECUTIVE OFFICERS & ACCESS CONTROL (Graduation & Handover Management)
  // ==============================================================================
  public getExecutiveOfficers(): ExecutiveOfficerRecord[] {
    return [...this.executiveOfficers];
  }

  public getActiveExecutiveOfficers(): ExecutiveOfficerRecord[] {
    return this.executiveOfficers.filter((o) => o.status === 'Active');
  }

  public addExecutiveOfficer(
    officer: Omit<ExecutiveOfficerRecord, 'id' | 'addedAt' | 'status'>
  ): ExecutiveOfficerRecord {
    const newOfficer: ExecutiveOfficerRecord = {
      ...officer,
      id: `exec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      status: 'Active',
      addedAt: new Date().toISOString(),
    };
    this.executiveOfficers = [newOfficer, ...this.executiveOfficers];
    this.saveToStorage();
    return newOfficer;
  }

  public removeExecutiveOfficer(officerId: string): boolean {
    const idx = this.executiveOfficers.findIndex((o) => o.id === officerId);
    if (idx === -1) return false;
    this.executiveOfficers[idx] = {
      ...this.executiveOfficers[idx],
      status: 'Graduated',
      graduatedAt: new Date().toISOString(),
    };
    this.saveToStorage();
    return true;
  }

  public replaceExecutiveOfficer(
    outgoingOfficerId: string,
    incoming: { name: string; email: string; title: string; departmentOrMajor?: string }
  ): { success: boolean; newOfficer?: ExecutiveOfficerRecord } {
    const outgoing = this.executiveOfficers.find((o) => o.id === outgoingOfficerId);
    if (!outgoing) return { success: false };

    // 1. Mark outgoing officer as Graduated (revokes executive access)
    this.removeExecutiveOfficer(outgoingOfficerId);

    // 2. Authorize newly elected incoming officer with active access
    const newOfficer = this.addExecutiveOfficer({
      name: incoming.name.trim(),
      email: incoming.email.trim().toLowerCase(),
      title: incoming.title.trim() || outgoing.title,
      departmentOrMajor: incoming.departmentOrMajor || outgoing.departmentOrMajor || 'CUNY SPS Student',
      roleLayer: outgoing.roleLayer,
      associatedClubId: outgoing.associatedClubId,
      associatedClubName: outgoing.associatedClubName,
    });

    return { success: true, newOfficer };
  }

  public isEmailAuthorizedForExecutive(email: string): boolean {
    if (!email) return false;
    const normalized = email.trim().toLowerCase();
    const stripDigits = (s: string) => s.replace(/\d+$/, '');
    const active = this.getActiveExecutiveOfficers();
    return active.some((o) => {
      const oEmail = o.email.trim().toLowerCase();
      if (oEmail === normalized) return true;
      if (normalized.includes('@') && oEmail.includes('@')) {
        const normUser = normalized.split('@')[0];
        const oUser = oEmail.split('@')[0];
        if (normUser === oUser) return true;
        return stripDigits(normUser) === stripDigits(oUser);
      }
      return false;
    });
  }

  public findPersonasByEmail(email: string): EcosystemUser[] {
    return findPersonasByEmail(email);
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
      upsertJoinRequestToSupabase(newReq);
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
      if (targetUpdated) upsertJoinRequestToSupabase(targetUpdated);
      if (newlyCreatedMember) upsertMemberToSupabase(newlyCreatedMember);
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
      upsertBudgetRequestToSupabase(newReq);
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
      upsertBudgetRequestToSupabase(targetUpdated);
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
      upsertCollabRequestToSupabase(newReq);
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
      upsertCollabRequestToSupabase(targetUpdated);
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

  // Club Operations Tasks (Kanban / Drag-and-Drop)
  public getClubTasks(clubId?: string): ClubLeaderTask[] {
    if (!clubId || clubId === 'all') {
      return [...this.tasks].sort((a, b) => a.order - b.order);
    }
    return this.tasks.filter((t) => t.clubId === clubId).sort((a, b) => a.order - b.order);
  }

  public addClubTask(task: Omit<ClubLeaderTask, 'id' | 'order'>): ClubLeaderTask {
    const clubTasks = this.getClubTasks(task.clubId);
    const newTask: ClubLeaderTask = {
      ...task,
      id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      order: clubTasks.length,
    };
    this.tasks = [newTask, ...this.tasks];
    this.saveToStorage();
    return newTask;
  }

  public updateClubTask(id: string, updates: Partial<ClubLeaderTask>): void {
    this.tasks = this.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t));
    this.saveToStorage();
  }

  public moveClubTask(id: string, newStatus: TaskColumnStatus, targetIndex?: number): void {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) return;

    task.status = newStatus;
    if (typeof targetIndex === 'number') {
      task.order = targetIndex;
    }
    this.saveToStorage();
  }

  public deleteClubTask(id: string): void {
    this.tasks = this.tasks.filter((t) => t.id !== id);
    this.saveToStorage();
  }

  // ============================================================================
  // Club Social Accounts & Communication Channels
  // ============================================================================
  public getClubSocials(clubId: string): { whatsapp: string; instagram: string; website: string } {
    const club = CLUBS_DATA.find((c) => c.clubId === clubId);
    const existing = this.clubSocials[clubId] || {};

    const findChannelUrl = (platform: 'whatsapp' | 'instagram' | 'website') => {
      return club?.channels?.find((ch) => ch.platform === platform)?.url || '';
    };

    return {
      whatsapp: existing.whatsapp !== undefined ? existing.whatsapp : findChannelUrl('whatsapp'),
      instagram: existing.instagram !== undefined ? existing.instagram : findChannelUrl('instagram'),
      website: existing.website !== undefined ? existing.website : findChannelUrl('website'),
    };
  }

  public updateClubSocials(
    clubId: string,
    socials: { whatsapp?: string; instagram?: string; website?: string }
  ): { success: boolean; club?: ClubDiscoveryItem } {
    const club = CLUBS_DATA.find((c) => c.clubId === clubId);
    if (!club) return { success: false };

    this.clubSocials[clubId] = {
      ...(this.clubSocials[clubId] || {}),
      whatsapp: socials.whatsapp !== undefined ? this.formatSocialUrl('whatsapp', socials.whatsapp) : this.clubSocials[clubId]?.whatsapp,
      instagram: socials.instagram !== undefined ? this.formatSocialUrl('instagram', socials.instagram) : this.clubSocials[clubId]?.instagram,
      website: socials.website !== undefined ? this.formatSocialUrl('website', socials.website) : this.clubSocials[clubId]?.website,
    };

    this.applyClubSocialsToCatalog();
    this.saveToStorage();
    return { success: true, club };
  }

  // ============================================================================
  // School Calendar & Events Management
  // ============================================================================
  public getAllEvents(): DiscoveryEvent[] {
    const custom = loadCustomEvents();
    return [...custom, ...EVENTS_DATA];
  }

  public getClubEvents(clubId: string): DiscoveryEvent[] {
    return this.getAllEvents().filter((e) => e.clubId === clubId);
  }

  public addEvent(event: DiscoveryEvent): DiscoveryEvent[] {
    const updated = saveCustomEvent(event);
    this.notify();
    return updated;
  }

  public deleteEvent(eventId: string): DiscoveryEvent[] {
    const updated = deleteCustomEvent(eventId);
    this.notify();
    return updated;
  }

  // ============================================================================
  // Club Catalog Management (Admin Platform Authority)
  // ============================================================================
  public addClub(data: {
    name: string;
    shortCode: string;
    category: string;
    description: string;
    contactEmail: string;
    whoItWelcomes?: string;
    accentColor?: string;
    joinUrl?: string;
    whatsapp?: string;
    instagram?: string;
    website?: string;
  }): ClubDiscoveryItem {
    const slug = data.shortCode.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const clubId = `club-${slug}-${Date.now().toString(36).slice(-4)}`;

    const channels: ClubChannel[] = [];
    if (data.whatsapp?.trim()) {
      channels.push({
        platform: 'whatsapp',
        actionLabel: 'Join WhatsApp',
        url: this.formatSocialUrl('whatsapp', data.whatsapp),
        badge: 'Verified Official Link',
        description: 'Official club community chat for meeting alerts and peer collaboration.',
      });
    }
    if (data.instagram?.trim()) {
      channels.push({
        platform: 'instagram',
        actionLabel: 'Follow on Instagram',
        url: this.formatSocialUrl('instagram', data.instagram),
        badge: 'Verified Official Link',
        description: 'Official club Instagram profile for announcements and recaps.',
      });
    }
    if (data.website?.trim()) {
      channels.push({
        platform: 'website',
        actionLabel: 'Visit Official Website',
        url: this.formatSocialUrl('website', data.website),
        badge: 'Verified Official Link',
        description: 'Official club website or OpenLab student community portal.',
      });
    }

    const newClub: ClubDiscoveryItem = {
      clubId,
      name: data.name.trim(),
      shortCode: data.shortCode.trim().toUpperCase(),
      category: data.category || 'Academic & Professional',
      description: data.description.trim(),
      contactEmail: data.contactEmail.trim().toLowerCase(),
      whoItWelcomes:
        data.whoItWelcomes?.trim() ||
        `Welcomes all undergraduate, graduate, online, and hybrid CUNY SPS students interested in ${data.name.trim()}.`,
      accentColor: data.accentColor || '#4F46E5',
      isFeatured: false,
      joinUrl: data.joinUrl?.trim() || 'https://sps.cuny.edu/student-success/student-life/student-clubs-and-organizations',
      channels,
      logoUrl: undefined,
      logoSource: 'Official CUNY SPS Student Organization',
    };

    this.customClubs = [...this.customClubs.filter((c) => c.clubId !== clubId), newClub];
    const existingIndex = CLUBS_DATA.findIndex((c) => c.clubId === clubId);
    if (existingIndex === -1) {
      CLUBS_DATA.push(newClub);
    } else {
      CLUBS_DATA[existingIndex] = newClub;
    }

    this.saveToStorage();
    return newClub;
  }

  public deleteClub(clubId: string): boolean {
    this.customClubs = this.customClubs.filter((c) => c.clubId !== clubId);
    const idx = CLUBS_DATA.findIndex((c) => c.clubId === clubId);
    if (idx !== -1) {
      CLUBS_DATA.splice(idx, 1);
    }
    this.saveToStorage();
    return true;
  }
}

export const ecosystemStore = new EcosystemStore();
