import { useCallback, useEffect, useState } from 'react';
import {
  AuthSession,
  clearStoredSession,
  getValidAuthSession,
  signInWithEmailPassword,
  signUpWithEmailPassword,
} from '../lib/firebaseClient';

export function useAuth() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const valid = await getValidAuthSession();
        if (active) setSession(valid);
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const next = await signInWithEmailPassword(email, password);
    setSession(next);
    return next;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const next = await signUpWithEmailPassword(email, password);
    setSession(next);
    return next;
  }, []);

  const signOut = useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  return {
    session,
    authLoading,
    signIn,
    signUp,
    signOut,
  };
}
