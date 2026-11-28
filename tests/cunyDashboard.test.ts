import assert from 'node:assert/strict';
import test from 'node:test';
import type { EcosystemUser, UserRoleLayer } from '../src/data/ecosystemStore';
import { resolveDesignatedDashboard, verifyRouteAccess } from '../src/utils/rbac';

function user(roleLayer: UserRoleLayer): EcosystemUser {
  return {
    userId: 'test-identity',
    email: 'person@login.cuny.edu',
    name: 'Test User',
    title: 'Test role',
    departmentOrMajor: 'CUNY',
    roleLayer,
    avatarInitials: 'TU',
  };
}

test('verified roles land in their assigned Hub dashboards', () => {
  assert.equal(resolveDesignatedDashboard(user('ADMIN')).targetRoute, 'admin-portal');
  assert.equal(resolveDesignatedDashboard(user('LEADER')).targetRoute, 'leader-portal');
  assert.equal(resolveDesignatedDashboard(user('MEMBER')).targetRoute, 'student-discovery');
});

test('guest, member and leader deep links respect dashboard permissions', () => {
  for (const profile of [null, user('MEMBER')]) {
    assert.equal(verifyRouteAccess('#leader-portal', profile).allowed, false);
    assert.equal(verifyRouteAccess('#/admin-portal', profile).allowed, false);
  }
  assert.equal(verifyRouteAccess('#/leader-portal', user('LEADER')).allowed, true);
  assert.equal(verifyRouteAccess('#admin', user('LEADER')).fallbackHash, 'leader-portal');
  assert.equal(verifyRouteAccess('#admin-portal', user('ADMIN')).allowed, true);
});
