import { getAuthErrorKey } from '@/features/auth/services/auth-errors'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { SubscriptionPlanFormValues } from '../schemas/subscription-schemas'
import { normalizeSubscriptionFilters } from './subscription-filters'
import {
  subscriptionStatuses,
  type SubscriptionDetail,
  type SubscriptionFilterInput,
  type SubscriptionHistoryItem,
  type SubscriptionListItem,
  type SubscriptionListResult,
  type SubscriptionMemberOption,
  type SubscriptionPlan,
  type SubscriptionStatus,
} from '../types'

function isSubscriptionStatus(value: string): value is SubscriptionStatus {
  return subscriptionStatuses.some((status) => status === value)
}

export async function fetchSubscriptionPlans(includeInactive = false): Promise<SubscriptionPlan[]> {
  const { data, error } = await getSupabaseClient().rpc('get_subscription_plans', {
    p_include_inactive: includeInactive,
  })
  if (error) throw error
  return data
}

export async function searchSubscriptionMembers(search: string): Promise<SubscriptionMemberOption[]> {
  const { data, error } = await getSupabaseClient().rpc('search_subscription_members', {
    p_search: search.trim(),
  })
  if (error) throw error
  return data
}

export async function fetchSubscriptions(input: SubscriptionFilterInput = {}): Promise<SubscriptionListResult> {
  const filters = normalizeSubscriptionFilters(input)
  const { data, error } = await getSupabaseClient().rpc('get_subscriptions', {
    p_search: filters.search,
    p_plan_id: filters.planId,
    p_status: filters.status,
    p_limit: filters.limit,
    p_offset: filters.offset,
  })
  if (error) throw error

  const subscriptions = data.flatMap((row): SubscriptionListItem[] => {
    if (row.id === null) return []
    if (
      row.member_id === null
      || row.member_name === null
      || row.plan_id === null
      || row.plan_name === null
      || row.plan_price === null
      || row.start_date === null
      || row.end_date === null
      || row.status === null
      || row.created_at === null
      || !isSubscriptionStatus(row.status)
    ) throw new Error('Subscription list returned an incomplete record.')
    return [{
      id: row.id,
      member_id: row.member_id,
      member_name: row.member_name,
      member_email: row.member_email,
      plan_id: row.plan_id,
      plan_name: row.plan_name,
      plan_price: row.plan_price,
      start_date: row.start_date,
      end_date: row.end_date,
      status: row.status,
      created_by_name: row.created_by_name,
      created_at: row.created_at,
    }]
  })

  return { subscriptions, totalCount: Number(data[0]?.total_count ?? 0) }
}

export async function fetchSubscriptionDetail(id: string): Promise<SubscriptionDetail | null> {
  const { data, error } = await getSupabaseClient().rpc('get_subscription_detail', {
    p_subscription_id: id,
  })
  if (error) throw error
  const row = data[0]
  if (!row) return null
  if (!isSubscriptionStatus(row.status)) throw new Error('Subscription detail contained an invalid status.')
  return row
}

export async function fetchMemberSubscriptionHistory(memberId: string): Promise<SubscriptionHistoryItem[]> {
  const { data, error } = await getSupabaseClient().rpc('get_member_subscription_history', {
    p_member_id: memberId,
  })
  if (error) throw error
  return data.map((row) => {
    if (!isSubscriptionStatus(row.status)) throw new Error('Member subscription history contained an invalid status.')
    return row
  })
}

export async function fetchMySubscriptions(): Promise<SubscriptionHistoryItem[]> {
  const { data, error } = await getSupabaseClient().rpc('get_my_subscriptions')
  if (error) throw error
  return data.map((row) => {
    if (!isSubscriptionStatus(row.status)) throw new Error('Member subscription history contained an invalid status.')
    return row
  })
}

export async function createSubscriptionPlan(values: SubscriptionPlanFormValues) {
  const { data, error } = await getSupabaseClient().rpc('create_subscription_plan', {
    p_name: values.name,
    p_description: values.description || null,
    p_price: values.price,
    p_duration_days: values.duration_days,
  })
  if (error) throw error
  return data
}

export async function updateSubscriptionPlan(planId: string, values: SubscriptionPlanFormValues) {
  const { error } = await getSupabaseClient().rpc('update_subscription_plan', {
    p_plan_id: planId,
    p_name: values.name,
    p_description: values.description || null,
    p_price: values.price,
    p_duration_days: values.duration_days,
  })
  if (error) throw error
}

export async function setSubscriptionPlanActive(planId: string, isActive: boolean) {
  const { error } = await getSupabaseClient().rpc('set_subscription_plan_active', {
    p_plan_id: planId,
    p_is_active: isActive,
  })
  if (error) throw error
}

export async function createSubscription(
  input: { memberId: string; planId: string; startDate: string; replaceExisting: boolean },
) {
  const { data, error } = await getSupabaseClient().rpc('create_subscription', {
    p_member_id: input.memberId,
    p_plan_id: input.planId,
    p_start_date: input.startDate,
    p_replace_existing: input.replaceExisting,
  })
  if (error) throw error
  return data
}

export async function renewSubscription(subscriptionId: string, planId: string) {
  const { data, error } = await getSupabaseClient().rpc('renew_subscription', {
    p_subscription_id: subscriptionId,
    p_plan_id: planId,
  })
  if (error) throw error
  return data
}

export async function cancelSubscription(subscriptionId: string, reason: string) {
  const { error } = await getSupabaseClient().rpc('cancel_subscription', {
    p_subscription_id: subscriptionId,
    p_cancel_reason: reason.trim() || null,
  })
  if (error) throw error
}

export async function refreshSubscriptionStatuses() {
  const { data, error } = await getSupabaseClient().rpc('refresh_subscription_statuses')
  if (error) throw error
  return data
}

export function getSubscriptionErrorKey(error: unknown) {
  const code = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : ''
  const message = typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
    ? error.message
    : ''
  const status = typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
    ? error.status
    : 0

  if (code === 'P0001') {
    if (message === 'subscription_overlap') return 'errors.activeOverlap'
    if (message === 'plan_inactive') return 'errors.planInactive'
    if (message === 'subscription_not_renewable') return 'errors.notRenewable'
    if (message === 'subscription_not_cancellable') return 'errors.notCancellable'
  }
  if (code === '42501') return 'errors.permissionDenied'
  if (code === 'P0002') return 'errors.notFound'
  if (code === '22023' || code === '22003' || code === '22008' || code === '23514' || code === '22P02' || code === '23503') return 'errors.invalidInput'
  if (status === 401 || code === 'PGRST301' || code === 'session_not_found') return 'errors.sessionExpired'
  if (getAuthErrorKey(error) === 'errors.network') return 'errors.network'
  return 'errors.generic'
}

export function isSubscriptionOverlapError(error: unknown) {
  return getSubscriptionErrorKey(error) === 'errors.activeOverlap'
}
