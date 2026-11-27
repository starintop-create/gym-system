import type { ProfileRow } from '@/lib/supabase/database.types'

export const accountStatuses = ['active', 'suspended', 'deactivated'] as const
export const memberRoles = ['owner', 'admin', 'member'] as const
export const MEMBERS_PAGE_SIZE = 20

export type AccountStatus = ProfileRow['account_status']
export type MemberRole = (typeof memberRoles)[number]

export type MemberListItem = {
  user_id: string
  full_name: string
  phone: string
  email: string | null
  roles: MemberRole[]
  account_status: AccountStatus
  created_at: string
  updated_at: string
}

export type MemberFilters = {
  search: string | null
  status: AccountStatus | null
  role: MemberRole | null
  limit: number
  offset: number
}

export type MemberFilterInput = {
  search?: unknown
  status?: unknown
  role?: unknown
  limit?: unknown
  offset?: unknown
}

export type MemberListResult = {
  members: MemberListItem[]
  totalCount: number
}

export type MemberDetail = MemberListItem
