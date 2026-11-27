import {
  accountStatuses,
  memberRoles,
  MEMBERS_PAGE_SIZE,
  type AccountStatus,
  type MemberFilterInput,
  type MemberFilters,
  type MemberRole,
} from '../types'

function isAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === 'string' && accountStatuses.some((status) => status === value)
}

function isMemberRole(value: unknown): value is MemberRole {
  return typeof value === 'string' && memberRoles.some((role) => role === value)
}

function normalizeInteger(value: unknown, fallback: number) {
  const parsed = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim() !== ''
      ? Number(value)
      : Number.NaN
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback
}

export function normalizeMemberFilters(input: MemberFilterInput = {}): MemberFilters {
  const trimmedSearch = typeof input.search === 'string' ? input.search.trim() : ''
  const requestedLimit = normalizeInteger(input.limit, MEMBERS_PAGE_SIZE)
  const requestedOffset = normalizeInteger(input.offset, 0)

  return {
    search: trimmedSearch || null,
    status: isAccountStatus(input.status) ? input.status : null,
    role: isMemberRole(input.role) ? input.role : null,
    limit: Math.min(100, Math.max(1, requestedLimit)),
    offset: Math.max(0, requestedOffset),
  }
}
