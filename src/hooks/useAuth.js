import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import {
  attachNativeOAuthListener,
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
        onNotify?.('Signed in with Google');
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

  const handleSignInGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      onNotify?.(err?.message || 'Could not start Google sign-in');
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
    signInWithGoogle: handleSignInGoogle,
    signOut: handleSignOut,
  };
}
