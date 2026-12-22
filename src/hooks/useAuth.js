import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import {
  attachNativeOAuthListener,
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle,
  signOutAccount,
} from '../lib/auth.js';

export function useAuth(onNotify) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) {
          setSession(data?.session || null);
          setAuthLoading(false);
        }
      })
      .catch(() => {
        if (active) setAuthLoading(false);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession || null);
      if (event === 'SIGNED_IN') {
        onNotify?.('Signed in & syncing cloud data');
      } else if (event === 'SIGNED_OUT') {
        onNotify?.('Signed out');
      }
    });

    const detachNative = attachNativeOAuthListener(({ error }) => {
      if (error) {
        onNotify?.(`Sign-in failed: ${error.message}`);
      }
    });

    return () => {
      active = false;
      subscription?.subscription?.unsubscribe();
      detachNative();
    };
  }, [onNotify]);

  const handleSignInEmail = useCallback(async (email, password) => {
    setAuthBusy(true);
    try {
      await signInWithEmail(email, password);
      return { ok: true, message: '' };
    } catch (err) {
      const msg = err?.message || 'Invalid email or password';
      onNotify?.(msg);
      return { ok: false, message: msg };
    } finally {
      setAuthBusy(false);
    }
  }, [onNotify]);

  const handleSignUpEmail = useCallback(async (email, password) => {
    setAuthBusy(true);
    try {
      const data = await signUpWithEmail(email, password);
      if (data?.session) {
        return { ok: true, message: 'Account created and signed in!' };
      }
      const msg = 'Account created! Check your email inbox to confirm, then sign in.';
      onNotify?.(msg);
      return { ok: true, message: msg };
    } catch (err) {
      const msg = err?.message || 'Could not create account';
      onNotify?.(msg);
      return { ok: false, message: msg };
    } finally {
      setAuthBusy(false);
    }
  }, [onNotify]);

  const handleSignInGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      return { ok: true, message: '' };
    } catch (err) {
      const msg = err?.message || 'Could not start Google sign-in';
      onNotify?.(msg);
      return { ok: false, message: msg };
    } finally {
      setAuthBusy(false);
    }
  }, [onNotify]);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutAccount();
    } catch (err) {
      onNotify?.(err?.message || 'Could not sign out');
    } finally {
      setAuthBusy(false);
    }
  }, [onNotify]);

  return {
    session,
    user: session?.user || null,
    authLoading,
    authBusy,
    isConfigured: isSupabaseConfigured,
    signInWithEmail: handleSignInEmail,
    signUpWithEmail: handleSignUpEmail,
    signInWithGoogle: handleSignInGoogle,
    signOut: handleSignOut,
  };
}
