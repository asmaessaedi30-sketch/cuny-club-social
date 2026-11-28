import type { User } from '@supabase/supabase-js';
import type { EcosystemUser } from '../data/ecosystemStore';
import { supabaseClient } from './supabaseClient';
import { enrichUserWithRbac } from '../utils/rbac';

const providerId = String(import.meta.env?.VITE_CUNY_SSO_PROVIDER_ID || '').trim().toLowerCase();
export const isCunyLoginConfigured = Boolean(
  supabaseClient && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(providerId)
);

export async function startCunyLogin(): Promise<void> {
  if (!isCunyLoginConfigured || !supabaseClient) throw new Error('CUNY Login is unavailable.');
  const callback = new URL(window.location.pathname, window.location.origin);
  const { data, error } = await supabaseClient.auth.signInWithSSO({
    providerId,
    options: { redirectTo: callback.href, skipBrowserRedirect: true },
  });
  if (error || !data.url) throw new Error('Could not connect to CUNY Login.');
  window.location.assign(data.url);
}

interface RoleAssignment {
  identity_id: string;
  role_layer: 'ADMIN' | 'LEADER' | 'MEMBER' | null;
  name: string | null;
  title: string | null;
  department_or_major: string | null;
  associated_club_id: string | null;
  associated_club_name: string | null;
  avatar_initials: string | null;
}

function buildUser(identity: User, assignments: RoleAssignment[]): EcosystemUser {
  const leaders = assignments.filter((row) => row.role_layer === 'LEADER' && row.associated_club_id);
  const admin = assignments.find((row) => row.role_layer === 'ADMIN');
  const leader = leaders[0];
  const profile = admin || leader || assignments.find((row) => row.role_layer === 'MEMBER');
  const name = profile?.name || identity.email!.split('@')[0];
  return enrichUserWithRbac({
    userId: identity.id,
    email: identity.email!,
    name,
    roleLayer: admin ? 'ADMIN' : leader ? 'LEADER' : 'MEMBER',
    title: profile?.title || 'CUNY Member',
    departmentOrMajor: profile?.department_or_major || 'CUNY',
    associatedClubId: leader?.associated_club_id || undefined,
    associatedClubName: leader?.associated_club_name || undefined,
    leaderClubIds: [...new Set(leaders.flatMap((row) => row.associated_club_id ? [row.associated_club_id] : []))],
    isPlatformAdmin: Boolean(admin),
    avatarInitials: profile?.avatar_initials || name.slice(0, 2).toUpperCase(),
  });
}

export async function loadCunyUser(accessToken: string): Promise<EcosystemUser> {
  if (!isCunyLoginConfigured || !supabaseClient) throw new Error('CUNY Login is unavailable.');
  const { data: { user }, error } = await supabaseClient.auth.getUser(accessToken);
  if (error || !user?.email || user.app_metadata.provider !== `sso:${providerId}`) {
    throw new Error('The session could not be verified with CUNY Login.');
  }

  const { data, error: roleError } = await supabaseClient.rpc('get_cuny_hub_roles');
  if (roleError || !data?.length || data.some((row: RoleAssignment) => row.identity_id !== user.id)) throw new Error('Club Social Hub could not verify your access.');
  return buildUser(user, data);
}
