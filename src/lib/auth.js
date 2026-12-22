import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { supabase } from './supabase.js';

export const ANDROID_REDIRECT_URL = 'com.ledgerly.expenses://login-callback';

export function getRedirectUrl() {
  if (Capacitor.isNativePlatform()) {
    return ANDROID_REDIRECT_URL;
  }
  return `${window.location.origin}${window.location.pathname}`;
}

export async function signInWithEmail(email, password) {
  if (!supabase) throw new Error('Supabase is not configured yet.');
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function signUpWithEmail(email, password) {
  if (!supabase) throw new Error('Supabase is not configured yet.');
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: getRedirectUrl(),
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithGoogle() {
  if (!supabase) {
    throw new Error('Supabase is not configured yet.');
  }

  // Check quickly whether Google provider is enabled before opening a dead error tab
  try {
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    });
    if (res.ok) {
      const settings = await res.json();
      if (settings?.external && settings.external.google === false) {
        throw new Error(
          'Google Login is disabled in Supabase. Use Email & Password above, or enable Google in Supabase Auth → Providers.'
        );
      }
    }
  } catch (err) {
    if (err?.message?.includes('disabled in Supabase')) throw err;
    // ignore transient settings check error and continue
  }

  if (Capacitor.isNativePlatform()) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: ANDROID_REDIRECT_URL,
        skipBrowserRedirect: true,
        queryParams: {
          prompt: 'select_account',
        },
      },
    });
    if (error) throw error;
    if (!data?.url) throw new Error('Could not start Google sign-in.');
    await Browser.open({ url: data.url, windowName: '_self' });
    return;
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getRedirectUrl(),
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) throw error;
}

export async function signOutAccount() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export function attachNativeOAuthListener(onResult) {
  if (!supabase || !Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  let listenerHandle = null;

  const handleUrl = async (rawUrl) => {
    if (!rawUrl || !rawUrl.startsWith(ANDROID_REDIRECT_URL)) return;
    try {
      await Browser.close();
    } catch {
      // browser may already be closed
    }

    try {
      const parsed = new URL(rawUrl);
      const errDesc =
        parsed.searchParams.get('error_description') || parsed.searchParams.get('error');
      if (errDesc) {
        onResult?.({ error: new Error(errDesc) });
        return;
      }

      const code = parsed.searchParams.get('code');
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        onResult?.({ error: error || null });
        return;
      }

      onResult?.({ error: null });
    } catch (err) {
      onResult?.({ error: err instanceof Error ? err : new Error('Sign-in failed') });
    }
  };

  CapApp.addListener('appUrlOpen', ({ url }) => {
    handleUrl(url);
  }).then((handle) => {
    if (removed) {
      handle.remove();
    } else {
      listenerHandle = handle;
    }
  });

  return () => {
    removed = true;
    listenerHandle?.remove();
  };
}
