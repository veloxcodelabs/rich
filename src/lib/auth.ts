import type { MemberProfile } from '../types';
import { authErrorMessage } from './validation';
import { loadOwnProfile, type ProfileDraft } from './profile';
import { AUTH_REDIRECT_URL, supabase } from './supabase';

export type SignUpOutcome =
  | { status: 'signed-in'; profile: MemberProfile }
  | { status: 'confirm-email'; email: string }
  | { status: 'error'; message: string };

export async function signUpWithPasscode(
  email: string,
  passcode: string,
  draft: ProfileDraft,
): Promise<SignUpOutcome> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password: passcode,
    options: {
      emailRedirectTo: AUTH_REDIRECT_URL,
      data: {
        full_name: draft.fullName.trim(),
        cohort: draft.cohort,
        age: draft.age,
        residence: draft.residence,
        asset_tier: draft.assetTier,
        profession: draft.profession,
        enterprise: draft.enterprise,
        education: draft.education,
        headline: draft.headline,
        bio: draft.bio,
        ideal_date: draft.idealDate,
        portrait_url: draft.portraitUrl,
      },
    },
  });

  if (error) return { status: 'error', message: authErrorMessage(error) };

  // Supabase returns an empty identities list when the email is already registered
  // and confirmation is enabled, so the response does not reveal the account.
  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    return {
      status: 'error',
      message: 'An account with this email already exists. Sign in, or reset your passcode.',
    };
  }

  if (data.session && data.user) {
    return { status: 'signed-in', profile: await loadOwnProfile(data.user) };
  }

  return { status: 'confirm-email', email: email.trim() };
}

export async function signInWithPasscode(
  email: string,
  passcode: string,
): Promise<{ profile: MemberProfile } | { message: string }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password: passcode,
  });
  if (error || !data.user) return { message: authErrorMessage(error) };
  return { profile: await loadOwnProfile(data.user) };
}

export async function requestPasscodeReset(email: string): Promise<string | null> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: AUTH_REDIRECT_URL,
  });
  return error ? authErrorMessage(error) : null;
}

export async function updatePasscode(passcode: string): Promise<string | null> {
  const { error } = await supabase.auth.updateUser({ password: passcode });
  return error ? authErrorMessage(error) : null;
}
