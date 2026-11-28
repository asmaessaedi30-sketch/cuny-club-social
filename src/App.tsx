/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { StudentDiscoveryApp } from './components/StudentDiscoveryApp';
import { AdminPortalView } from './components/AdminPortalView';
import { RoleLoginModal } from './components/RoleLoginModal';
import { CunyLoginPortalView } from './components/CunyLoginPortalView';
import { ecosystemStore, EcosystemUser } from './data/ecosystemStore';

export default function App() {
  const [currentUser, setCurrentUser] = useState<EcosystemUser | null>(() =>
    ecosystemStore.getCurrentUser()
  );
  const [appMode, setAppMode] = useState<'student-discovery' | 'admin-portal' | 'cuny-login'>('student-discovery');
  const [cunyLoginEmail, setCunyLoginEmail] = useState('');
  const [showRoleModal, setShowRoleModal] = useState(false);

  useEffect(() => {
    const unsub = ecosystemStore.subscribe(() => {
      const user = ecosystemStore.getCurrentUser();
      setCurrentUser(user);
      if (user?.roleLayer !== 'ADMIN' && appMode === 'admin-portal') {
        setAppMode('student-discovery');
      }
    });
    return () => unsub();
  }, [appMode]);

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#cuny-login' || hash === '#login.cuny.edu' || hash === '#login') {
        setAppMode('cuny-login');
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const handleOpenAdminPortal = () => {
    if (currentUser?.roleLayer === 'ADMIN') {
      setAppMode('admin-portal');
    } else {
      setShowRoleModal(true);
    }
  };

  const handleExitAdminPortal = () => {
    setAppMode('student-discovery');
  };

  const handleRedirectToCunyLogin = (email: string) => {
    setCunyLoginEmail(email);
    setShowRoleModal(false);
    window.location.hash = 'cuny-login';
    setAppMode('cuny-login');
  };

  // Full-page CUNY Login Portal Mode
  if (appMode === 'cuny-login') {
    return (
      <CunyLoginPortalView
        initialEmail={cunyLoginEmail}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          window.location.hash = '';
          if (user.roleLayer === 'ADMIN') {
            setAppMode('admin-portal');
          } else {
            setAppMode('student-discovery');
          }
        }}
        onCancel={() => {
          window.location.hash = '';
          setAppMode('student-discovery');
        }}
      />
    );
  }

  // Admin Portal Mode
  if (appMode === 'admin-portal' && currentUser?.roleLayer === 'ADMIN') {
    return (
      <>
        <AdminPortalView
          currentAdmin={currentUser}
          onExitToStudentView={handleExitAdminPortal}
        />
        <RoleLoginModal
          isOpen={showRoleModal}
          onClose={() => setShowRoleModal(false)}
          currentUser={currentUser}
          onSelectUser={(u) => {
            setCurrentUser(u);
            if (u?.roleLayer === 'ADMIN') {
              setAppMode('admin-portal');
            } else {
              setAppMode('student-discovery');
            }
          }}
          onRequestCunyLogin={handleRedirectToCunyLogin}
        />
      </>
    );
  }

  // Student Discovery App Mode
  return (
    <>
      <StudentDiscoveryApp
        currentUser={currentUser}
        onOpenRoleModal={() => setShowRoleModal(true)}
        onOpenAdminPortal={handleOpenAdminPortal}
        onOpenCunyLogin={() => handleRedirectToCunyLogin('')}
      />
      <RoleLoginModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        currentUser={currentUser}
        onSelectUser={(u) => {
          setCurrentUser(u);
          if (u?.roleLayer === 'ADMIN') {
            setAppMode('admin-portal');
          }
        }}
        onRequestCunyLogin={handleRedirectToCunyLogin}
      />
    </>
  );
}
