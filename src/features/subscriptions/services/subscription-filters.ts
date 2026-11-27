import { subscriptionStatuses, type SubscriptionFilterInput, type SubscriptionFilters, type SubscriptionStatus } from '../types'

const uuidPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
const defaultLimit = 20

function isSubscriptionStatus(value: unknown): value is SubscriptionStatus {
  return typeof value === 'string' && subscriptionStatuses.some((status) => status === value)
}

function finiteInteger(value: unknown, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.trunc(value)
}

export function normalizeSubscriptionFilters(input: SubscriptionFilterInput = {}): SubscriptionFilters {
  const search = typeof input.search === 'string' ? input.search.trim() : ''
  const candidatePlanId = typeof input.planId === 'string' ? input.planId.trim() : ''
  const limit = Math.min(100, Math.max(1, finiteInteger(input.limit, defaultLimit)))

  return {
    search: search || null,
    planId: uuidPattern.test(candidatePlanId) ? candidatePlanId : null,
    status: isSubscriptionStatus(input.status) ? input.status : null,
    limit,
    offset: Math.max(0, finiteInteger(input.offset, 0)),
  }
}
