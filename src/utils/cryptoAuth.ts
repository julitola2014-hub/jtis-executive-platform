/**
 * Authentication helpers (Supabase Auth).
 *
 * Phase 1: there is no client-side password checking any more. No password, hash or "temporary code" is stored in
 * or compared by the browser. Supabase verifies credentials, and the Express server independently verifies the
 * resulting access token and decides the role (server/auth/identity.ts).
 */
import { supabase } from '../supabaseClient';

export async function authenticateWithSupabase(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    return { data, error };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

/** Starts Google sign-in through Supabase (the Google provider must be enabled in the Supabase dashboard). */
export async function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  });
}

/** Emails a password-recovery link. The response never reveals whether the address has an account. */
export async function requestPasswordResetEmail(email: string) {
  return supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: window.location.origin });
}

/** Sets a new password for the signed-in (or recovery-session) user. */
export async function updateOwnPassword(newPassword: string) {
  return supabase.auth.updateUser({ password: newPassword });
}

export async function signOutSupabase() {
  return supabase.auth.signOut();
}
