/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { StudentDiscoveryApp } from './components/StudentDiscoveryApp';
import { AdminPortalView } from './components/AdminPortalView';
import { ClubLeaderWorkspaceModal } from './components/ClubLeaderWorkspaceModal';
import { RoleLoginModal } from './components/RoleLoginModal';
import { CunyLoginPortalView } from './components/CunyLoginPortalView';
import { ecosystemStore, EcosystemUser } from './data/ecosystemStore';

export default function App() {
  const [currentUser, setCurrentUser] = useState<EcosystemUser | null>(() =>
    ecosystemStore.getCurrentUser()
  );
  const [appMode, setAppMode] = useState<'student-discovery' | 'admin-portal' | 'leader-portal' | 'cuny-login'>('student-discovery');
  const [cunyLoginEmail, setCunyLoginEmail] = useState('');
  const [showRoleModal, setShowRoleModal] = useState(false);

  // Check on load, page restoration (bfcache back navigation), and tab focus if user completed CUNY SSO
  const checkPendingSso = () => {
    try {
      const pendingUserStr = localStorage.getItem('cuny_sso_pending_user');
      if (pendingUserStr) {
        const pendingUser: EcosystemUser = JSON.parse(pendingUserStr);
        localStorage.removeItem('cuny_sso_pending_user');
        ecosystemStore.setCurrentUser(pendingUser);
        setCurrentUser(pendingUser);
        setShowRoleModal(false);

        if (pendingUser.roleLayer === 'ADMIN') {
          window.location.hash = 'admin-portal';
          setAppMode('admin-portal');
        } else if (pendingUser.roleLayer === 'LEADER') {
          window.location.hash = 'leader-portal';
          setAppMode('leader-portal');
        } else {
          window.location.hash = '';
          setAppMode('student-discovery');
        }
      }
    } catch (e) {
      console.error('Error recovering pending CUNY SSO user', e);
    }
  };

  useEffect(() => {
    checkPendingSso();

    const handlePageShow = () => {
      checkPendingSso();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkPendingSso();
      }
    };

    const handleWindowFocus = () => {
      checkPendingSso();
    };

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  useEffect(() => {
    const unsub = ecosystemStore.subscribe(() => {
      const user = ecosystemStore.getCurrentUser();
      setCurrentUser(user);
      if (user?.roleLayer !== 'ADMIN' && appMode === 'admin-portal') {
        setAppMode('student-discovery');
      }
      if (user?.roleLayer !== 'LEADER' && user?.roleLayer !== 'ADMIN' && appMode === 'leader-portal') {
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
      } else if (hash === '#admin-portal' || hash === '#admin') {
        if (currentUser?.roleLayer === 'ADMIN') {
          setAppMode('admin-portal');
        }
      } else if (hash === '#leader-portal' || hash === '#leader') {
        if (currentUser?.roleLayer === 'LEADER' || currentUser?.roleLayer === 'ADMIN') {
          setAppMode('leader-portal');
        }
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [currentUser]);

  const handleOpenAdminPortal = () => {
    if (currentUser?.roleLayer === 'ADMIN') {
      window.location.hash = 'admin-portal';
      setAppMode('admin-portal');
    } else {
      setShowRoleModal(true);
    }
  };

  const handleOpenLeaderPortal = () => {
    if (currentUser?.roleLayer === 'LEADER' || currentUser?.roleLayer === 'ADMIN') {
      window.location.hash = 'leader-portal';
      setAppMode('leader-portal');
    } else {
      handleRedirectToCunyLogin('');
    }
  };

  const handleExitAdminPortal = () => {
    window.location.hash = '';
    setAppMode('student-discovery');
  };

  const handleRedirectToCunyLogin = (email: string) => {
    setCunyLoginEmail(email);
    setShowRoleModal(false);
    window.location.hash = 'cuny-login';
    setAppMode('cuny-login');
  };

  // Full-page CUNY Login SSO Gateway Mode
  if (appMode === 'cuny-login') {
    return (
      <CunyLoginPortalView
        initialEmail={cunyLoginEmail}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          // Redirect to leader or admin page depending on privilege
          if (user.roleLayer === 'ADMIN') {
            window.location.hash = 'admin-portal';
            setAppMode('admin-portal');
          } else if (user.roleLayer === 'LEADER') {
            window.location.hash = 'leader-portal';
            setAppMode('leader-portal');
          } else {
            window.location.hash = '';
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

  // Admin Portal Mode (Dedicated Governance Portal for Parsh and Anthony)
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
            } else if (u?.roleLayer === 'LEADER') {
              setAppMode('leader-portal');
            } else {
              setAppMode('student-discovery');
            }
          }}
          onRequestCunyLogin={handleRedirectToCunyLogin}
        />
      </>
    );
  }

  // Leader Portal Mode (Dedicated Executive Workspace for Club Officers)
  if (appMode === 'leader-portal' && (currentUser?.roleLayer === 'LEADER' || currentUser?.roleLayer === 'ADMIN')) {
    return (
      <>
        <ClubLeaderWorkspaceModal
          isOpen={true}
          isPageMode={true}
          onClose={() => {
            window.location.hash = '';
            setAppMode('student-discovery');
          }}
          currentUser={currentUser}
        />
        <RoleLoginModal
          isOpen={showRoleModal}
          onClose={() => setShowRoleModal(false)}
          currentUser={currentUser}
          onSelectUser={(u) => {
            setCurrentUser(u);
            if (u?.roleLayer === 'ADMIN') {
              setAppMode('admin-portal');
            } else if (u?.roleLayer === 'LEADER') {
              setAppMode('leader-portal');
            } else {
              setAppMode('student-discovery');
            }
          }}
          onRequestCunyLogin={handleRedirectToCunyLogin}
        />
      </>
    );
  }

  // Student Discovery App Mode (Public Student Catalog & Community Directory)
  return (
    <>
      <StudentDiscoveryApp
        currentUser={currentUser}
        onOpenRoleModal={() => setShowRoleModal(true)}
        onOpenAdminPortal={handleOpenAdminPortal}
        onOpenLeaderPortal={handleOpenLeaderPortal}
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
          } else if (u?.roleLayer === 'LEADER') {
            setAppMode('leader-portal');
          } else {
            setAppMode('student-discovery');
          }
        }}
        onRequestCunyLogin={handleRedirectToCunyLogin}
      />
    </>
  );
}
