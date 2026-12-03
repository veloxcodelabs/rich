import type { User } from '@supabase/supabase-js';
import type { Gender, MemberProfile } from '../types';
import { supabase } from './supabase';

export type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string;
  cohort: Gender;
  age: number | null;
  residence: string | null;
  asset_tier: string | null;
  profession: string | null;
  enterprise: string | null;
  education: string | null;
  headline: string | null;
  bio: string | null;
  ideal_date: string | null;
  portrait_url: string | null;
};

const COUNTRY_BY_CITY: Record<string, string> = {
  Monaco: 'Monaco',
  London: 'United Kingdom',
  Paris: 'France',
  'New York': 'United States',
  Dubai: 'United Arab Emirates',
  Zurich: 'Switzerland',
  Milan: 'Italy',
  'Los Angeles': 'United States',
};

const DEFAULT_PORTRAIT: Record<Gender, string> = {
  male: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
  female: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
};

export type ProfileDraft = {
  fullName: string;
  cohort: Gender;
  age: number;
  residence: string;
  assetTier: string;
  profession: string;
  enterprise: string;
  education: string;
  headline: string;
  bio: string;
  idealDate: string;
  portraitUrl: string;
};

function metadataString(meta: Record<string, unknown>, key: string): string {
  const value = meta[key];
  return typeof value === 'string' ? value : '';
}

export function draftFromUser(user: User): ProfileDraft {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const cohort: Gender = meta.cohort === 'male' ? 'male' : 'female';
  const ageValue = Number(meta.age);
  const age = Number.isInteger(ageValue) && ageValue >= 18 && ageValue <= 80 ? ageValue : 28;
  const residence = metadataString(meta, 'residence') || 'Monaco';
  const fullName = metadataString(meta, 'full_name') || user.email?.split('@')[0] || 'Member';
  return {
    fullName,
    cohort,
    age,
    residence,
    assetTier: metadataString(meta, 'asset_tier'),
    profession: metadataString(meta, 'profession'),
    enterprise: metadataString(meta, 'enterprise'),
    education: metadataString(meta, 'education'),
    headline: metadataString(meta, 'headline'),
    bio: metadataString(meta, 'bio'),
    idealDate: metadataString(meta, 'ideal_date'),
    portraitUrl: metadataString(meta, 'portrait_url') || DEFAULT_PORTRAIT[cohort],
  };
}

export function profileToMember(row: ProfileRow): MemberProfile {
  const cohort: Gender = row.cohort === 'male' ? 'male' : 'female';
  const city = row.residence || 'Monaco';
  const name = row.full_name?.trim() || 'Member';
  return {
    id: row.id,
    name,
    age: row.age || 28,
    gender: cohort,
    headline: row.headline || `${row.profession || 'Member'} based in ${city}`,
    profession: row.profession || '',
    companyOrAffiliation: row.enterprise || '',
    education: row.education || '',
    location: {
      city,
      country: COUNTRY_BY_CITY[city] || city,
    },
    netWorthBracket: row.asset_tier || undefined,
    bio: row.bio || '',
    photos: [row.portrait_url || DEFAULT_PORTRAIT[cohort]],
    badges: [
      { label: 'Black Tier Founding', type: 'black_card' },
      { label: 'Asset Verified', type: 'verified_asset' },
      { label: 'Club Approved', type: 'founder' },
    ],
    lifestyle: ['Private Aviation', 'Fine Art', 'Superyachts', 'Haute Horlogerie'],
    interests: ['Michelin Dining', 'Opera & Galas', 'Wine Collecting', 'Philanthropy'],
    favoriteDestinations: [city, 'St. Moritz', "Cap d'Antibes", 'Aspen'],
    idealDate: row.ideal_date || '',
    passions: ['Art Basel', 'Monaco Yacht Show', 'Wimbledon Private Box'],
    luxuryPreferences: {
      champagne: 'Dom Pérignon P2 2004',
      watchOrJewelry: 'Patek Philippe Nautilus / Graff Diamonds',
      preferredGetaway: 'Villa in Saint-Jean-Cap-Ferrat',
      fineDining: "L'Ambroisie Paris",
    },
    verified: true,
    activeStatus: 'Online',
  };
}

function rowFromDraft(id: string, email: string | null, draft: ProfileDraft): ProfileRow {
  return {
    id,
    email,
    full_name: draft.fullName,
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
  };
}

export async function loadOwnProfile(user: User): Promise<MemberProfile> {
  const draft = draftFromUser(user);
  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (!error && data) {
    return profileToMember(data as ProfileRow);
  }

  if (!error && !data) {
    await supabase.from('profiles').insert(rowFromDraft(user.id, user.email ?? null, draft));
  }

  return profileToMember(rowFromDraft(user.id, user.email ?? null, draft));
}

export async function saveMemberProfile(profile: MemberProfile): Promise<string | null> {
  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: profile.name,
      headline: profile.headline,
      bio: profile.bio,
      ideal_date: profile.idealDate,
      profession: profile.profession,
      enterprise: profile.companyOrAffiliation,
      education: profile.education,
      residence: profile.location.city,
      asset_tier: profile.netWorthBracket ?? null,
      portrait_url: profile.photos[0] ?? null,
    })
    .eq('id', profile.id);

  if (error) {
    console.error('Failed to save profile', error);
    return 'Could not save your dossier. Please try again.';
  }
  return null;
}
