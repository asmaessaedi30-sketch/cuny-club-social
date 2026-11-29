/**
 * Modular CUNY SSO & Institutional Authentication Module
 *
 * Prepared for CUNY IT Domain Registration & OIDC/SAML SSO Handover.
 * Provides configuration, status tracking, safe disabled redirection during pilot,
 * and standard Demo Personas for testing role-based workflows prior to IT approval.
 */

import { EcosystemUser, ecosystemStore, DEFAULT_PERSONAS } from '../data/ecosystemStore';
import { enrichUserWithRbac, RbacRoleDefinition, RBAC_ROLE_MATRIX } from '../utils/rbac';

export type SsoRegistrationStatus = 'pending_it_registration' | 'pilot_review' | 'live_production';

export interface CunySsoConfig {
  /**
   * Current deployment status with Central CUNY IT.
   */
  status: SsoRegistrationStatus;

  /**
   * Flag indicating whether real external OIDC/SAML redirection is enabled.
   * Kept false during pilot demonstration to prevent unregistered domain errors.
   */
  isRedirectEnabled: boolean;

  /**
   * Official CUNY Login SSO Identity Provider authority endpoint.
   * Once registered with Microsoft Entra ID / CUNY Login, this will point to
   * the institutional login authority (e.g. login.microsoftonline.com / managelogin.cuny.edu).
   */
  authorityUrl: string;

  /**
   * Application / Client ID assigned by CUNY IT upon registration.
   */
  clientId: string;

  /**
   * Microsoft Entra ID (Azure AD) Tenant ID for CUNY SPS.
   */
  tenantId: string;

  /**
   * Designated production/staging redirect URI for authentication callback.
   */
  redirectUri: string;

  /**
   * Required OIDC scopes for institutional profile and group claim resolution.
   */
  scopes: string[];

  /**
   * Explanatory text for reviewers, auditors, and students.
   */
  pilotNotice: string;

  /**
   * Point of contact for institutional integration handover.
   */
  itContact: {
    department: string;
    office: string;
    email: string;
  };
}

/**
 * Institutional SSO Configuration Object
 *
 * TO ACTIVATE REAL CUNY SSO IN THE FUTURE:
 * 1. Register the production domain with CUNY Central IT (Microsoft Entra ID / CUNY Login).
 * 2. Set clientId and tenantId provided by CUNY IT.
 * 3. Change status to 'live_production' and isRedirectEnabled to true.
 */
export const CUNY_SSO_CONFIG: CunySsoConfig = {
  status: 'pending_it_registration',
  isRedirectEnabled: false, // Disabled to prevent unregistered domain errors on pilot
  authorityUrl: 'https://managelogin.cuny.edu/OIMSelfService/manageAuthentication',
  clientId: 'cuny-sps-club-social-hub-pilot', // Pending official CUNY IT application registration
  tenantId: 'cuny.edu',
  redirectUri: typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '',
  scopes: ['openid', 'profile', 'email', 'Directory.Read.All'],
  pilotNotice:
    'Pilot Preview — This is an unverified student prototype for testing and demonstration only. Official CUNY Login SSO is pending IT domain registration. Please do not enter real CUNY passwords or sensitive student information.',
  itContact: {
    department: 'CUNY SPS Office of Student Life',
    office: 'Student Life Technology & Governance',
    email: 'studentlife@sps.cuny.edu',
  },
};

/**
 * Explanatory content shown when CUNY Login button is clicked during pilot preview.
 */
export const SSO_EXPLANATION = {
  title: 'Official CUNY Login (Pending IT SSO Registration)',
  subtitle: 'Institutional Domain & Single Sign-On Registration in Progress',
  summary:
    'Institutional SSO via CUNY Login (login.cuny.edu / Microsoft Entra ID) is currently pending domain registration with CUNY Central IT. External redirection is disabled in this pilot build to prevent unregistered redirect URI errors.',
  safetyNotice:
    'Please do not enter real CUNY passwords, CUNYfirst credentials, or sensitive student records into this pilot prototype.',
  handoverChecklist: [
    {
      step: '1. Production Domain Whitelisting',
      desc: 'Register production GitHub Pages / custom domain in CUNY Microsoft Entra ID portal.',
      status: 'Pending IT Request',
    },
    {
      step: '2. Client ID & Secret Provisioning',
      desc: 'Obtain dedicated OAuth 2.0 / SAML 2.0 enterprise application credentials.',
      status: 'Ready for IT Provisioning',
    },
    {
      step: '3. Role Claims & Attribute Mapping',
      desc: 'Map @spsmail.cuny.edu and @login.cuny.edu claims directly to Level 1, 2, and 3 RBAC permissions.',
      status: 'Architecture Defined',
    },
  ],
  demoAlternative:
    'In the meantime, leadership, faculty advisors, and student reviewers can test all role-based views and permissions using the built-in Demo Role Switcher below.',
};

/**
 * Standard Demo Personas for testing role-based flows without real credentials.
 */
export interface DemoRoleOption {
  role: 'MEMBER' | 'LEADER' | 'ADMIN';
  label: string;
  persona: EcosystemUser;
  clearanceLevel: number;
  description: string;
  featuresUnlocked: string[];
}

export const DEMO_ROLES: DemoRoleOption[] = [
  {
    role: 'MEMBER',
    label: 'Student Member',
    persona: {
      userId: 'demo-student-taylor',
      name: 'Taylor Jordan',
      email: 'taylor.jordan@stu-mail.sps.cuny.edu',
      roleLayer: 'MEMBER',
      title: 'Authenticated CUNY Student Member',
      departmentOrMajor: 'Information Systems, B.S.',
      avatarInitials: 'TJ',
    },
    clearanceLevel: 1,
    description: 'Explore the 34 student clubs, RSVP to campus events, submit join requests, and view member directory.',
    featuresUnlocked: [
      'Campus Club Directory & Channels',
      'One-Click Calendar Event RSVP & .ics',
      'In-App Club Membership Application',
      'Verified Student Discussions & Resources',
    ],
  },
  {
    role: 'LEADER',
    label: 'Club Leader',
    persona: DEFAULT_PERSONAS.find((p) => p.userId === 'lead-ai-abdul') || {
      userId: 'lead-ai-abdul',
      name: 'Abdul Rahman',
      email: 'ABDUL.RAHMAN45@stu-mail.sps.cuny.edu',
      roleLayer: 'LEADER',
      title: 'AI Club President',
      departmentOrMajor: 'CUNY SPS Student',
      associatedClubId: 'club-ai',
      associatedClubName: 'Artificial Intelligence Club',
      avatarInitials: 'AR',
    },
    clearanceLevel: 2,
    description: 'Lead an organization with the Executive Workspace: review member applications, submit budget requests, and pitch cross-club collaborations.',
    featuresUnlocked: [
      'Club Leader Workspace Access',
      'Review & Approve Join Applications',
      'Submit & Track Club Budget Proposals',
      'Pitch Multi-Club Collaborations',
      'Add Events to Campus Calendar',
    ],
  },
  {
    role: 'ADMIN',
    label: 'Reviewer / Admin',
    persona: DEFAULT_PERSONAS.find((p) => p.userId === 'admin-parsh') || {
      userId: 'admin-parsh',
      name: 'Parshotam Lal (Parsh)',
      email: 'Parshotam.Lal@cuny.edu',
      roleLayer: 'ADMIN',
      title: 'Student Association Co-Chair / Platform Admin',
      departmentOrMajor: 'Student Association Executive Board',
      isPlatformAdmin: true,
      avatarInitials: 'PL',
    },
    clearanceLevel: 3,
    description: 'Institutional administration: review club funding requests, audit membership rosters, and manage student governance across all 34 clubs.',
    featuresUnlocked: [
      'Dedicated Admin Governance Portal',
      'Approve / Reject Club Budget Requests',
      'Full Cross-Club Roster Directory & Export',
      'Real-Time Audit Trail & System Analytics',
    ],
  },
];

/**
 * Initiates CUNY SSO authentication.
 * During pilot preview, this safely returns an explanation without redirecting to prevent unregistered domain errors.
 */
export function initiateCunySso(): {
  allowed: boolean;
  message: string;
  config: CunySsoConfig;
} {
  if (CUNY_SSO_CONFIG.isRedirectEnabled && CUNY_SSO_CONFIG.status === 'live_production') {
    // When live in production:
    if (typeof window !== 'undefined') {
      window.location.href = CUNY_SSO_CONFIG.authorityUrl;
    }
    return {
      allowed: true,
      message: 'Redirecting to official CUNY Login identity provider...',
      config: CUNY_SSO_CONFIG,
    };
  }

  // Pilot preview safe interception:
  return {
    allowed: false,
    message: SSO_EXPLANATION.summary,
    config: CUNY_SSO_CONFIG,
  };
}

/**
 * Activates a demo persona with full RBAC clearance for safe local evaluation.
 */
export function activateDemoRole(role: 'MEMBER' | 'LEADER' | 'ADMIN', userOverride?: EcosystemUser): EcosystemUser {
  const selectedPersona = userOverride || DEMO_ROLES.find((d) => d.role === role)?.persona || DEMO_ROLES[0].persona;
  const enriched = enrichUserWithRbac(selectedPersona);
  ecosystemStore.setCurrentUser(enriched);
  return enriched;
}

/**
 * Exits demo mode and resets session back to public student visitor.
 */
export function exitDemoMode(): void {
  ecosystemStore.logout();
  if (typeof window !== 'undefined') {
    window.location.hash = '';
  }
}

/**
 * Determines whether the active session is running in Demo Mode.
 */
export function isDemoMode(user: EcosystemUser | null): boolean {
  // During pilot preview, all mock sessions operate in demo mode
  return Boolean(user);
}
