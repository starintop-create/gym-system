import { getAuthErrorKey } from '@/features/auth/services/auth-errors'
import type { MemberCreateFormValues, MemberUpdateFormValues } from '../schemas/member-schemas'
import { normalizeMemberFilters } from './member-filters'
import {
  accountStatuses,
  memberRoles,
  type AccountStatus,
  type MemberDetail,
  type MemberFilterInput,
  type MemberListItem,
  type MemberListResult,
  type MemberRole,
} from '../types'
import { getSupabaseClient } from '@/lib/supabase/client'
import { markMemberCreateReloginRequired } from '@/lib/auth/session-notices'

type MemberRpcRow = {
  user_id: string | null
  full_name: string | null
  phone: string | null
  email: string | null
  roles: string[] | null
  account_status: AccountStatus | null
  created_at: string | null
  updated_at: string | null
}

function isMemberRole(value: string): value is MemberRole {
  return memberRoles.some((role) => role === value)
}

function isAccountStatus(value: string): value is AccountStatus {
  return accountStatuses.some((status) => status === value)
}

function toMemberListItem(row: MemberRpcRow): MemberListItem | null {
  if (
    row.user_id === null
    || row.full_name === null
    || row.phone === null
    || row.roles === null
    || row.account_status === null
    || row.created_at === null
    || row.updated_at === null
    || !isAccountStatus(row.account_status)
  ) return null

  return {
    user_id: row.user_id,
    full_name: row.full_name,
    phone: row.phone,
    email: row.email,
    roles: row.roles.filter(isMemberRole),
    account_status: row.account_status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export async function fetchMembers(filters: MemberFilterInput = {}): Promise<MemberListResult> {
  const normalized = normalizeMemberFilters(filters)
  const { data, error } = await getSupabaseClient().rpc('get_members', {
    search: normalized.search,
    status: normalized.status,
    role: normalized.role,
    limit: normalized.limit,
    offset: normalized.offset,
  })

  if (error) throw error

  return {
    members: data.flatMap((row) => {
      const member = toMemberListItem(row)
      return member ? [member] : []
    }),
    totalCount: Number(data[0]?.total_count ?? 0),
  }
}

export async function fetchMemberDetail(userId: string): Promise<MemberDetail | null> {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(userId)) return null

  const { data, error } = await getSupabaseClient().rpc('get_member_detail', {
    target_user_id: userId,
  })

  if (error) throw error
  const row = data[0]
  if (!row) return null

  const member = toMemberListItem(row)
  if (!member) throw new Error('Member detail returned an incomplete record.')
  return member
}

export async function updateMember(userId: string, values: MemberUpdateFormValues) {
  const { error } = await getSupabaseClient().rpc('update_member', {
    target_user_id: userId,
    member_full_name: values.full_name,
    member_phone: values.phone,
  })
  if (error) throw error
}

export async function setMemberStatus(userId: string, status: AccountStatus) {
  const { error } = await getSupabaseClient().rpc('set_member_status', {
    target_user_id: userId,
    selected_status: status,
  })
  if (error) throw error
}

export class DuplicateMemberEmailError extends Error {
  readonly code = 'email_exists'

  constructor() {
    super('A user with this email already exists.')
    this.name = 'DuplicateMemberEmailError'
  }
}

export class MemberCreateSignOutError extends Error {
  constructor() {
    super('The newly created member session could not be cleared.')
    this.name = 'MemberCreateSignOutError'
  }
}

export async function createMemberAccount(input: MemberCreateFormValues) {
  const client = getSupabaseClient()
  const { data, error } = await client.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.full_name,
        phone: input.phone,
      },
      emailRedirectTo: new URL('/login', window.location.origin).toString(),
    },
  })

  if (error) throw error
  if (!data.user) throw new Error('Member registration did not return a user.')
  if (data.user.identities?.length === 0) throw new DuplicateMemberEmailError()

  if (data.session) {
    markMemberCreateReloginRequired()
    const { error: signOutError } = await client.auth.signOut({ scope: 'local' })
    if (signOutError) {
      if (import.meta.env.DEV) console.error('New member session sign-out failed:', signOutError)
      throw new MemberCreateSignOutError()
    }
    return { requiresEmailConfirmation: false, administratorMustSignInAgain: true }
  }

  return { requiresEmailConfirmation: true, administratorMustSignInAgain: false }
}

export function getMemberErrorKey(error: unknown) {
  if (error instanceof MemberCreateSignOutError) return 'create.sessionReplacedSignOutFailed'

  const code = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : ''
  const status = typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
    ? error.status
    : 0

  if (error instanceof DuplicateMemberEmailError || code === 'user_already_exists' || code === 'email_exists') {
    return 'errors.duplicateEmail'
  }
  if (code === '42501') return 'errors.permissionDenied'
  if (code === 'P0002') return 'errors.notFound'
  if (code === '22023' || code === '23514' || code === '22P02') return 'errors.invalidInput'
  if (status === 401 || code === 'PGRST301' || code === 'session_not_found') return 'errors.sessionExpired'
  if (getAuthErrorKey(error) === 'errors.network') return 'errors.network'
  return 'errors.generic'
}
