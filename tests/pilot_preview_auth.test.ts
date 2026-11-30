import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { PilotBanner } from '../src/components/PilotBanner';
import { SsoPendingModal } from '../src/components/SsoPendingModal';
import { RoleLoginModal } from '../src/components/RoleLoginModal';
import { StudentDiscoveryApp } from '../src/components/StudentDiscoveryApp';
import {
  CUNY_SSO_CONFIG,
  SSO_EXPLANATION,
  DEMO_ROLES,
  initiateCunySso,
  activateDemoRole,
  isDemoMode,
  isValidCunyEmail,
  requestCunyEmailOtp,
  verifyCunyEmailOtp,
  getPendingEmailOtp,
  clearPendingEmailOtp,
  SAMPLE_CUNY_EMAILS,
} from '../src/lib/cunyAuth';
import { resolveDesignatedDashboard, RBAC_ROLE_MATRIX, canLeaderAccessClub } from '../src/utils/rbac';
import { ecosystemStore, EcosystemUser } from '../src/data/ecosystemStore';
import { ClubLeaderTasksBoard } from '../src/components/ClubLeaderTasksBoard';
import { ClubLeaderWorkspaceModal } from '../src/components/ClubLeaderWorkspaceModal';
import { CunyLoginPortalView } from '../src/components/CunyLoginPortalView';

// Ensure in-memory localStorage for Node test runner
if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage?.getItem) {
  const store = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  } as any;
}

test('Requirement 1: Pilot Preview Banner renders required text and safety notice', () => {
  const html = renderToString(React.createElement(PilotBanner));

  // Must contain the exact required notice
  const requiredText =
    'Pilot Preview — This is an unverified student prototype for testing and demonstration only. Official CUNY Login SSO is pending IT domain registration. Please do not enter real CUNY passwords or sensitive student information.';

  assert.match(html, /Pilot Preview/i, 'Must contain "Pilot Preview" header');
  assert.match(
    html,
    /This is an unverified student prototype for testing and demonstration only/i,
    'Must state unverified student prototype for testing'
  );
  assert.match(
    html,
    /Official CUNY Login SSO is pending IT domain registration/i,
    'Must state pending IT domain registration'
  );
  assert.match(
    html,
    /Please do not enter real CUNY passwords or sensitive student information/i,
    'Must warn against entering real passwords or sensitive data'
  );
});

test('Requirement 2: CUNY Login button state is preserved with Pending IT SSO Registration badge and disabled redirect', () => {
  const html = renderToString(React.createElement(StudentDiscoveryApp));

  // CUNY Login button is visible and clearly badged
  assert.match(html, /CUNY Login/i, 'Sign in button must remain visible in UI');
  assert.match(html, /Pending IT SSO/i, 'Must badge CUNY Login as Pending IT SSO');

  // Must not contain broken direct external href to unregistered domain on the login trigger
  assert.doesNotMatch(html, /href="https:\/\/managelogin\.cuny\.edu/i, 'Must not directly trigger unhandled external navigation');

  // Modular handler verifies external redirect is blocked safely
  const ssoAttempt = initiateCunySso();
  assert.equal(ssoAttempt.allowed, false, 'External redirection must be disabled in pilot build');
  assert.match(ssoAttempt.message, /pending domain registration/i, 'Must provide clear pending registration message');
});

test('Requirement 2: SsoPendingModal provides clear IT registration explanation and avoids broken redirects', () => {
  const modalHtml = renderToString(
    React.createElement(SsoPendingModal, {
      isOpen: true,
      onClose: () => {},
      onSelectRole: () => {},
    })
  );

  assert.match(modalHtml, /CUNY Login \(Pending IT SSO Registration\)/i, 'Modal must display pending registration title');
  assert.match(modalHtml, /External Redirection Disabled/i, 'Modal must explain external redirection is disabled');
  assert.match(modalHtml, /Security Notice/i, 'Modal must provide security notice');
  assert.match(modalHtml, /Handover Readiness/i, 'Modal must outline IT handover readiness');
});

test('Requirement 3: Demo Role Switcher provides Student Member, Club Leader, and Reviewer/Admin roles', () => {
  assert.equal(DEMO_ROLES.length, 3, 'Must provide exactly the 3 distinct testing roles');

  const memberRole = DEMO_ROLES.find((r) => r.role === 'MEMBER');
  const leaderRole = DEMO_ROLES.find((r) => r.role === 'LEADER');
  const adminRole = DEMO_ROLES.find((r) => r.role === 'ADMIN');

  assert.ok(memberRole, 'Student Member role must exist');
  assert.equal(memberRole.label, 'Student Member');
  assert.equal(memberRole.clearanceLevel, 1);

  assert.ok(leaderRole, 'Club Leader role must exist');
  assert.equal(leaderRole.label, 'Club Leader');
  assert.equal(leaderRole.clearanceLevel, 2);

  assert.ok(adminRole, 'Reviewer / Admin role must exist');
  assert.equal(adminRole.label, 'Reviewer / Admin');
  assert.equal(adminRole.clearanceLevel, 3);

  // Test dynamic landing dashboard resolution for each role
  const memberNav = resolveDesignatedDashboard(memberRole.persona);
  assert.equal(memberNav.targetRoute, 'student-discovery');

  const leaderNav = resolveDesignatedDashboard(leaderRole.persona);
  assert.equal(leaderNav.targetRoute, 'leader-portal');
  assert.equal(leaderNav.hash, 'leader-portal');

  const adminNav = resolveDesignatedDashboard(adminRole.persona);
  assert.equal(adminNav.targetRoute, 'admin-portal');
  assert.equal(adminNav.hash, 'admin-portal');
});

test('Requirement 3: RoleLoginModal renders Enter Demo Preview and Role Switcher options', () => {
  const modalHtml = renderToString(
    React.createElement(RoleLoginModal, {
      isOpen: true,
      onClose: () => {},
      currentUser: null,
      onSelectUser: () => {},
    })
  );

  assert.match(modalHtml, /Enter Demo Preview/i, 'Must contain prominent Enter Demo Preview option');
  assert.match(modalHtml, /Student Member/i, 'Must feature Student Member demo role');
  assert.match(modalHtml, /Club Leader/i, 'Must feature Club Leader demo role');
  assert.match(modalHtml, /Reviewer \/ Admin/i, 'Must feature Reviewer / Admin demo role');
});

test('Requirement 3: Demo Mode indicator is displayed in header when active with switch/exit controls', () => {
  const leaderPersona = DEMO_ROLES.find((r) => r.role === 'LEADER')!.persona;
  const enrichedLeader = activateDemoRole('LEADER', leaderPersona);

  const html = renderToString(
    React.createElement(StudentDiscoveryApp, {
      currentUser: enrichedLeader,
    })
  );

  assert.match(html, /Demo Mode/i, 'Header must display clear Demo Mode indicator');
  assert.match(html, /Switch Role/i, 'Header must provide quick Switch Role control');
  assert.match(html, /Exit/i, 'Header must provide quick exit control');

  // Verify helper detects active demo mode
  assert.equal(isDemoMode(enrichedLeader), true);
});

test('Requirement 4: SSO Integration module is structured modularly for future IT handover', () => {
  assert.ok(CUNY_SSO_CONFIG, 'SSO configuration object must exist');
  assert.equal(CUNY_SSO_CONFIG.status, 'pending_it_registration');
  assert.equal(CUNY_SSO_CONFIG.isRedirectEnabled, false);
  assert.ok(CUNY_SSO_CONFIG.authorityUrl, 'Authority URL must be defined');
  assert.ok(CUNY_SSO_CONFIG.clientId, 'Client ID placeholder must be configured');
  assert.ok(CUNY_SSO_CONFIG.scopes.includes('openid'), 'Must specify openid scope');
  assert.ok(CUNY_SSO_CONFIG.scopes.includes('profile'), 'Must specify profile scope');
  assert.ok(CUNY_SSO_CONFIG.scopes.includes('email'), 'Must specify email scope');
  assert.ok(CUNY_SSO_CONFIG.itContact.email, 'IT contact must be defined');
});

test('Requirement: Draggable Tasks Board enables Kanban workflow and state updates', () => {
  // Test ecosystemStore task management
  const aiTasks = ecosystemStore.getClubTasks('club-ai');
  assert.ok(aiTasks.length >= 3, 'AI Club must have pre-seeded operational tasks');

  // Verify task structure
  const firstTask = aiTasks[0];
  assert.ok(firstTask.id, 'Task must have a unique ID');
  assert.ok(firstTask.title, 'Task must have a title');
  assert.ok(['todo', 'in_progress', 'review', 'done'].includes(firstTask.status), 'Task status must be valid');

  // Test moving task across Kanban columns
  const initialStatus = firstTask.status;
  const targetStatus = initialStatus === 'done' ? 'in_progress' : 'done';
  ecosystemStore.moveClubTask(firstTask.id, targetStatus);

  const updatedTasks = ecosystemStore.getClubTasks('club-ai');
  const updatedTask = updatedTasks.find((t) => t.id === firstTask.id);
  assert.equal(updatedTask?.status, targetStatus, 'Task status must update upon move');

  // Test adding a new task
  const newTask = ecosystemStore.addClubTask({
    clubId: 'club-ai',
    title: 'Automated Test Deliverable',
    description: 'Verifying Kanban drag-and-drop store mechanics',
    assigneeName: 'Abdul Rahman',
    priority: 'High',
    category: 'Event Operations',
    dueDate: '2026-12-15',
    status: 'todo',
  });
  assert.ok(newTask.id, 'New task must receive an ID');

  const afterAdd = ecosystemStore.getClubTasks('club-ai');
  assert.ok(afterAdd.some((t) => t.id === newTask.id), 'Newly added task must exist in store');

  // Test deleting task
  ecosystemStore.deleteClubTask(newTask.id);
  const afterDelete = ecosystemStore.getClubTasks('club-ai');
  assert.equal(afterDelete.some((t) => t.id === newTask.id), false, 'Deleted task must be removed');

  // Test React rendering of ClubLeaderTasksBoard
  const mockUser: EcosystemUser = {
    userId: 'user-abdul-ai',
    name: 'Abdul Rahman',
    email: 'abdul.rahman@spsmail.cuny.edu',
    title: 'AI Club President',
    roleLayer: 'LEADER',
    associatedClubId: 'club-ai',
    associatedClubName: 'Artificial Intelligence Club',
  };

  const html = renderToString(
    React.createElement(ClubLeaderTasksBoard, {
      clubId: 'club-ai',
      clubName: 'Artificial Intelligence Club',
      currentUser: mockUser,
    })
  );

  // Kanban Columns
  assert.match(html, /To Do/i, 'Must render To Do column');
  assert.match(html, /In Progress/i, 'Must render In Progress column');
  assert.match(html, /Under Review/i, 'Must render Under Review column');
  assert.match(html, /Completed/i, 'Must render Completed column');
  assert.match(html, /draggable="true"/i, 'Cards must have HTML5 draggable attribute enabled');
  assert.match(html, /Filter tasks or assignees/i, 'Search bar must be present');
});

test('Requirement: Scoped Leader Access prevents cross-club leader portal viewing', () => {
  const aiLeader: EcosystemUser = {
    userId: 'user-abdul-ai',
    name: 'Abdul Rahman',
    email: 'abdul.rahman@spsmail.cuny.edu',
    title: 'AI Club President',
    roleLayer: 'LEADER',
    associatedClubId: 'club-ai',
    associatedClubName: 'Artificial Intelligence Club',
  };

  const msaLeader: EcosystemUser = {
    userId: 'user-vasilah-msa',
    name: 'Vasilah Siddiqui',
    email: 'vasilah.siddiqui@spsmail.cuny.edu',
    title: 'MSA President',
    roleLayer: 'LEADER',
    associatedClubId: 'club-msa',
    associatedClubName: 'Muslim Students Association',
  };

  const platformAdmin: EcosystemUser = {
    userId: 'user-parsh-admin',
    name: 'Parshva Shah',
    email: 'parshva.shah@spsmail.cuny.edu',
    title: 'Student Association Co-Chair',
    roleLayer: 'ADMIN',
  };

  const studentMember: EcosystemUser = {
    userId: 'user-member-1',
    name: 'Elena Rostova',
    email: 'elena.rostova@spsmail.cuny.edu',
    title: 'Active Student Member',
    roleLayer: 'MEMBER',
  };

  // 1. AI Club Leader can access AI Club
  assert.equal(canLeaderAccessClub(aiLeader, 'club-ai'), true, 'AI Club Leader must have access to AI Club');

  // 2. AI Club Leader CANNOT access MSA or other clubs
  assert.equal(canLeaderAccessClub(aiLeader, 'club-msa'), false, 'AI Club Leader MUST NOT access MSA portal');
  assert.equal(canLeaderAccessClub(aiLeader, 'club-gaming'), false, 'AI Club Leader MUST NOT access Gaming club portal');

  // 3. MSA Leader can access MSA but not AI Club
  assert.equal(canLeaderAccessClub(msaLeader, 'club-msa'), true, 'MSA Leader must have access to MSA');
  assert.equal(canLeaderAccessClub(msaLeader, 'club-ai'), false, 'MSA Leader MUST NOT access AI Club portal');

  // 4. Platform Admin (Level 3 Governance) can access all clubs
  assert.equal(canLeaderAccessClub(platformAdmin, 'club-ai'), true, 'Admin can access AI Club');
  assert.equal(canLeaderAccessClub(platformAdmin, 'club-msa'), true, 'Admin can access MSA');

  // 5. General Student Member cannot access leader portals
  assert.equal(canLeaderAccessClub(studentMember, 'club-ai'), false, 'Student Member cannot access AI Club leader portal');

  // 6. Test rendering of ClubLeaderWorkspaceModal for AI Leader:
  // Must render locked workspace badge, NOT the multi-club dropdown select
  const leaderHtml = renderToString(
    React.createElement(ClubLeaderWorkspaceModal, {
      isOpen: true,
      currentUser: aiLeader,
      isPageMode: true,
      onClose: () => {},
    })
  );

  assert.match(leaderHtml, /Assigned Charter \(Locked\)/i, 'Must display locked charter badge for leader');
  assert.doesNotMatch(leaderHtml, /<select[^>]*aria-label="Admin switch club workspace"/i, 'Must not show club switch select for leaders');

  // 7. Test rendering of ClubLeaderWorkspaceModal for Admin:
  // Must render Admin Oversight switch club selector
  const adminHtml = renderToString(
    React.createElement(ClubLeaderWorkspaceModal, {
      isOpen: true,
      currentUser: platformAdmin,
      isPageMode: true,
      onClose: () => {},
    })
  );

  assert.match(adminHtml, /Admin Oversight/i, 'Admin must see Admin Oversight badge');
  assert.match(adminHtml, /aria-label="Admin switch club workspace"/i, 'Admin must see club switch select');
});

test('Requirement: Phone view responsiveness prevents horizontal cutoff', () => {
  const aiLeader: EcosystemUser = {
    userId: 'user-abdul-ai',
    name: 'Abdul Rahman',
    email: 'abdul.rahman@spsmail.cuny.edu',
    title: 'AI Club President',
    roleLayer: 'LEADER',
    associatedClubId: 'club-ai',
    associatedClubName: 'Artificial Intelligence Club',
  };

  const html = renderToString(
    React.createElement(ClubLeaderWorkspaceModal, {
      isOpen: true,
      currentUser: aiLeader,
      isPageMode: true,
      onClose: () => {},
    })
  );

  // Tab container must have overflow-x-auto, no-scrollbar, and flex-nowrap to prevent cutoff
  assert.match(html, /overflow-x-auto/i, 'Tab navigation bar must support smooth horizontal scrolling');
  assert.match(html, /flex-nowrap/i, 'Tabs must not break or truncate haphazardly');
  assert.match(html, /whitespace-nowrap/i, 'Tab buttons must have whitespace-nowrap to prevent squished labels');

  // Container must use responsive padding for mobile viewports
  assert.match(html, /p-0 sm:p-4 md:p-6/i, 'Page mode container must be full-bleed on mobile');
  assert.match(html, /rounded-none sm:rounded-2xl/i, 'Card must be edge-to-edge on mobile phones to maximize width');
});

test('Plan B: CUNY institutional email domain validation restricts access to authentic CUNY domains', () => {
  // Accepted institutional domains
  assert.equal(isValidCunyEmail('student.name@spsmail.cuny.edu'), true, 'Must accept @spsmail.cuny.edu');
  assert.equal(isValidCunyEmail('student.name@stu-mail.sps.cuny.edu'), true, 'Must accept @stu-mail.sps.cuny.edu');
  assert.equal(isValidCunyEmail('faculty@sps.cuny.edu'), true, 'Must accept @sps.cuny.edu');
  assert.equal(isValidCunyEmail('admin@login.cuny.edu'), true, 'Must accept @login.cuny.edu');
  assert.equal(isValidCunyEmail('parshotam.lal@cuny.edu'), true, 'Must accept @cuny.edu');
  assert.equal(isValidCunyEmail('student@baruch.cuny.edu'), true, 'Must accept CUNY college subdomains');
  assert.equal(isValidCunyEmail('alumni.test@alumni.cuny.edu'), true, 'Must accept @alumni.cuny.edu');

  // Rejected personal and non-CUNY domains
  assert.equal(isValidCunyEmail('student@gmail.com'), false, 'Must reject @gmail.com');
  assert.equal(isValidCunyEmail('student@yahoo.com'), false, 'Must reject @yahoo.com');
  assert.equal(isValidCunyEmail('student@outlook.com'), false, 'Must reject @outlook.com');
  assert.equal(isValidCunyEmail(''), false, 'Must reject empty string');
  assert.equal(isValidCunyEmail('invalid-string'), false, 'Must reject invalid string');
});

test('Plan B: requestCunyEmailOtp generates a 6-digit verification code with 10-minute expiry', async () => {
  clearPendingEmailOtp();

  // Non-institutional email is rejected immediately
  const rejectRes = await requestCunyEmailOtp('impostor@gmail.com');
  assert.equal(rejectRes.success, false);
  assert.match(rejectRes.message, /Institutional Email Required/i);

  // Valid CUNY student email succeeds
  const testEmail = 'abdul.rahman45@spsmail.cuny.edu';
  const res = await requestCunyEmailOtp(testEmail);

  assert.equal(res.success, true);
  assert.equal(res.expiresInMinutes, 10);

  // Verify storage has the code securely without displaying on screen
  const pending = getPendingEmailOtp();
  assert.ok(pending);
  assert.equal(pending.email, testEmail);
  assert.match(pending.code, /^\d{6}$/, 'Code must be exactly 6 digits');
  assert.ok(pending.expiresAt > Date.now());
});

test('Plan B: verifyCunyEmailOtp authenticates student, rejects incorrect codes, and assigns RBAC clearance', async () => {
  clearPendingEmailOtp();

  const testEmail = 'abdul.rahman45@spsmail.cuny.edu';
  await requestCunyEmailOtp(testEmail);
  const correctCode = getPendingEmailOtp()!.code;

  // 1. Rejects wrong code
  const wrongCodeRes = await verifyCunyEmailOtp(testEmail, '000000');
  assert.equal(wrongCodeRes.success, false);
  assert.match(wrongCodeRes.error!, /Invalid 6-digit code/i);

  // 2. Rejects email mismatch
  const wrongEmailRes = await verifyCunyEmailOtp('other.student@spsmail.cuny.edu', correctCode);
  assert.equal(wrongEmailRes.success, false);
  assert.match(wrongEmailRes.error!, /email mismatch/i);

  // 3. Validates correct code and resolves known leader persona (Abdul Rahman)
  const successRes = await verifyCunyEmailOtp(testEmail, correctCode);
  assert.equal(successRes.success, true);
  assert.ok(successRes.user);
  assert.equal(successRes.user.email, testEmail);
  assert.equal(successRes.user.name, 'Abdul Rahman');
  assert.equal(successRes.user.roleLayer, 'LEADER');
  assert.equal(successRes.user.clearanceLevel, 2);
  assert.equal(successRes.user.associatedClubId, 'club-ai');

  // Verify session saved in store
  assert.equal(ecosystemStore.getCurrentUser()?.email, testEmail);

  // 4. Test auto-creation for unlisted CUNY student
  clearPendingEmailOtp();
  const newStudentEmail = 'jane.doe99@spsmail.cuny.edu';
  await requestCunyEmailOtp(newStudentEmail);
  const newCode = getPendingEmailOtp()!.code;
  const newRes = await verifyCunyEmailOtp(newStudentEmail, newCode);

  assert.equal(newRes.success, true);
  assert.ok(newRes.user);
  assert.equal(newRes.user.name, 'Jane Doe99');
  assert.equal(newRes.user.roleLayer, 'MEMBER');
  assert.equal(newRes.user.clearanceLevel, 1);
});

test('Plan B: UI modals render CUNY Email OTP verification, never display code on screen, and provide sample accounts', () => {
  const modalHtml = renderToString(
    React.createElement(SsoPendingModal, {
      isOpen: true,
      onClose: () => {},
      onSelectRole: () => {},
    })
  );

  // Must present Plan B verification section
  assert.match(modalHtml, /Plan B: Verify via CUNY Email Code/i, 'Must present Plan B Email Code verification');
  assert.match(modalHtml, /@spsmail\.cuny\.edu/i, 'Must specify institutional email requirement');
  assert.match(modalHtml, /Abdul Rahman/i, 'Must provide sample accounts for quick evaluator testing');

  // Security check: Must NEVER display the code on the screen!
  assert.doesNotMatch(modalHtml, /Pilot Preview Code:/i, 'Must NEVER display OTP code on user screen');
  assert.doesNotMatch(modalHtml, /Demo Code Simulation:/i, 'Must NEVER display simulated code on screen');

  // Verify full-page login portal view
  const portalHtml = renderToString(
    React.createElement(CunyLoginPortalView, {
      initialEmail: 'abdul.rahman45@spsmail.cuny.edu',
    })
  );

  assert.match(portalHtml, /Plan B: CUNY Email Verification/i, 'Login portal must feature Plan B verification');
  assert.match(portalHtml, /Send Code/i, 'Login portal must include Send Code button');
  assert.doesNotMatch(portalHtml, /Pilot Code:/i, 'Portal must NEVER display OTP code on user screen');
});


