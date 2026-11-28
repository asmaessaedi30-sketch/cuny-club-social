/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { StudentDiscoveryApp } from './components/StudentDiscoveryApp';
import { AdminPortalView } from './components/AdminPortalView';
import { ClubLeaderWorkspaceModal } from './components/ClubLeaderWorkspaceModal';
import { PresentationDemo } from './components/PresentationDemo';
import { CunyLoginPortalView } from './components/CunyLoginPortalView';
import { ecosystemStore, type EcosystemUser } from './data/ecosystemStore';
import { isCunyLoginConfigured, loadCunyUser, startCunyLogin } from './lib/cunyAuth';
import { supabaseClient } from './lib/supabaseClient';
import { normalizeHubHash, resolveDesignatedDashboard, verifyRouteAccess } from './utils/rbac';

function replaceHash(hash: string) {
  const url = new URL(window.location.href);
  url.hash = hash;
  window.history.replaceState(window.history.state, '', url);
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<EcosystemUser | null>(null);
  const [hash, setHash] = useState(() => normalizeHubHash(window.location.hash));
  const [checkingSession, setCheckingSession] = useState(isCunyLoginConfigured);
  const [notice, setNotice] = useState('');
  const authRevision = useRef(0);
  const signingOut = useRef(false);
  const startingLogin = useRef(false);

  const updateHash = (target: string, replace = false) => {
    if (replace) replaceHash(target);
    else window.location.hash = target;
    setHash(normalizeHubHash(window.location.hash));
  };

  useEffect(() => {
    const onHashChange = () => setHash(normalizeHubHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const client = supabaseClient;
    if (!client || !isCunyLoginConfigured) return;

    let disposed = false;
    let pending: ReturnType<typeof setTimeout> | undefined;
    let subscription: { unsubscribe: () => void } | undefined;
    let lastToken: string | undefined;

    const checkSession = async (session: Session | null, returning = false) => {
      const revision = ++authRevision.current;
      const token = session?.access_token;
      try {
        const user = token ? await loadCunyUser(token) : null;
        if (disposed || revision !== authRevision.current || signingOut.current) return;
        lastToken = token;
        ecosystemStore.setCurrentUser(user);
        setCurrentUser(user);
        if (returning && user) updateHash(resolveDesignatedDashboard(user).hash, true);
      } catch {
        if (disposed || revision !== authRevision.current || signingOut.current) return;
        ecosystemStore.setCurrentUser(null);
        setCurrentUser(null);
        setNotice('Club Social Hub could not verify your CUNY session. Please sign in again.');
      } finally {
        if (!disposed && revision === authRevision.current) setCheckingSession(false);
      }
    };

    const restore = async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');
      const callbackError = url.searchParams.has('error') || url.searchParams.has('error_code');

      if (code || callbackError) {
        for (const key of ['code', 'error', 'error_code', 'error_description']) url.searchParams.delete(key);
        window.history.replaceState(window.history.state, '', url);
        try {
          if (callbackError || !code) throw new Error('CUNY Login was unsuccessful.');
          const { data, error } = await client.auth.exchangeCodeForSession(code);
          if (error || !data.session) throw new Error('CUNY Login was unsuccessful.');
          await checkSession(data.session, true);
        } catch {
          if (disposed) return;
          await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
          updateHash('cuny-login', true);
          setNotice('CUNY sign-in could not be completed. Please try again.');
          setCheckingSession(false);
        }
      }

      if (disposed) return;
      subscription = client.auth.onAuthStateChange((event, session) => {
        if (signingOut.current || (session?.access_token && session.access_token === lastToken)) return;
        ++authRevision.current;
        if (event === 'SIGNED_OUT') {
          clearTimeout(pending);
          lastToken = undefined;
          void checkSession(null);
          return;
        }
        // Supabase holds an auth lock while notifying listeners.
        clearTimeout(pending);
        pending = setTimeout(() => void checkSession(session), 0);
      }).data.subscription;
    };

    void restore();
    return () => {
      disposed = true;
      clearTimeout(pending);
      subscription?.unsubscribe();
    };
  }, []);

  const access = verifyRouteAccess(hash, currentUser);
  useEffect(() => {
    if (!checkingSession && currentUser && !access.allowed) {
      updateHash(access.fallbackHash, true);
      setNotice(access.reason || 'You do not have access to this workspace.');
    }
  }, [checkingSession, currentUser, access.allowed, access.fallbackHash, access.reason]);

  const openLogin = async () => {
    if (startingLogin.current) return;
    setNotice('');
    if (!isCunyLoginConfigured) {
      updateHash('cuny-login');
      return;
    }

    startingLogin.current = true;
    try {
      await startCunyLogin();
    } catch {
      startingLogin.current = false;
      updateHash('cuny-login');
      setNotice('Could not connect to CUNY Login. Please try again.');
    }
  };
  const showHub = () => updateHash('');
  const signOut = async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    ++authRevision.current;
    ecosystemStore.setCurrentUser(null);
    setCurrentUser(null);
    updateHash('', true);
    setNotice('');
    try {
      const result = await supabaseClient?.auth.signOut({ scope: 'local' });
      if (result?.error) throw result.error;
    } catch {
      setNotice('Club Social Hub could not end the saved session.');
    } finally {
      signingOut.current = false;
    }
  };

  let page;
  if (checkingSession) {
    page = <p role="status" className="p-6 text-slate-700">Checking your CUNY session…</p>;
  } else if (hash === 'demo') {
    page = <PresentationDemo onExit={showHub} />;
  } else if ((!currentUser && !access.allowed) || ['cuny-login', 'login.cuny.edu', 'login'].includes(hash)) {
    page = <CunyLoginPortalView onCancel={showHub} onOpenDemo={() => updateHash('demo')} />;
  } else if (access.allowed && currentUser?.roleLayer === 'ADMIN' && ['admin-portal', 'admin'].includes(hash)) {
    page = <AdminPortalView currentAdmin={currentUser} onExitToStudentView={showHub} onSignOut={signOut} />;
  } else if (access.allowed && currentUser && ['leader-portal', 'leader'].includes(hash)) {
    page = (
      <ClubLeaderWorkspaceModal
        isOpen
        isPageMode
        currentUser={currentUser}
        onClose={showHub}
        onSignOut={signOut}
      />
    );
  } else {
    page = (
      <StudentDiscoveryApp
        currentUser={currentUser}
        onOpenAdminPortal={() => updateHash('admin-portal')}
        onOpenLeaderPortal={() => updateHash('leader-portal')}
        onOpenCunyLogin={openLogin}
        onSignOut={signOut}
      />
    );
  }

  return (
    <>
      {notice && (
        <div role="alert" className="flex items-center justify-between gap-4 bg-amber-100 px-4 py-3 text-sm text-amber-950">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="font-semibold">Dismiss</button>
        </div>
      )}
      {page}
    </>
  );
}
