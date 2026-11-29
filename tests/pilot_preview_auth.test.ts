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
} from '../src/lib/cunyAuth';
import { resolveDesignatedDashboard, RBAC_ROLE_MATRIX } from '../src/utils/rbac';
import { ecosystemStore } from '../src/data/ecosystemStore';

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
