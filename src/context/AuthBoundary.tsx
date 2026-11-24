import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';

/**
 * Owns the Supabase session. The whole app below is REMOUNTED whenever the signed-in user changes, so every data
 * loader re-runs with the right token (and no signed-out state or data can leak into the next user's session).
 */
interface AuthSessionValue {
  session: Session | null;
  /** True when the user arrived from a password-recovery email and must choose a new password. */
  recovery: boolean;
  /** True once the saved session has been read. */
  ready: boolean;
  finishRecovery: () => void;
}

const AuthSessionContext = createContext<AuthSessionValue>({ session: null, recovery: false, ready: false, finishRecovery: () => {} });

export const useAuthSession = () => useContext(AuthSessionContext);

export const AuthBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') setRecovery(false);
      setSession(next);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (!ready) {
    return (
      <div role="status" aria-live="polite" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontFamily: 'system-ui, sans-serif', color: '#0a3a26' }}>
        Checking your session…
      </div>
    );
  }

  const value: AuthSessionValue = { session, recovery, ready, finishRecovery: () => setRecovery(false) };
  const key = `${session?.user?.id || 'anon'}:${recovery ? 'recovery' : 'normal'}`;

  return (
    <AuthSessionContext.Provider value={value}>
      <React.Fragment key={key}>{children}</React.Fragment>
    </AuthSessionContext.Provider>
  );
};
