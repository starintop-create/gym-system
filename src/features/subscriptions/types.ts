export const subscriptionStatuses = ['active', 'expired', 'cancelled'] as const
export const SUBSCRIPTIONS_PAGE_SIZE = 20

export type SubscriptionStatus = (typeof subscriptionStatuses)[number]

export type SubscriptionPlan = {
  id: string
  name: string
  description: string | null
  price: number
  duration_days: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export type SubscriptionMemberOption = {
  member_id: string
  full_name: string
  phone: string
  email: string | null
}

export type SubscriptionListItem = {
  id: string
  member_id: string
  member_name: string
  member_email: string | null
  plan_id: string
  plan_name: string
  plan_price: number
  start_date: string
  end_date: string
  status: SubscriptionStatus
  created_by_name: string | null
  created_at: string
}

export type SubscriptionDetail = SubscriptionListItem & {
  member_phone: string
  duration_days: number
  cancelled_at: string | null
  cancel_reason: string | null
  created_by: string
  updated_at: string
}

export type SubscriptionHistoryItem = {
  id: string
  member_id: string
  member_name: string
  plan_id: string
  plan_name: string
  plan_price: number
  duration_days: number
  start_date: string
  end_date: string
  status: SubscriptionStatus
  cancelled_at: string | null
  cancel_reason: string | null
  created_by_name: string | null
  created_at: string
}

export type SubscriptionFilters = {
  search: string | null
  planId: string | null
  status: SubscriptionStatus | null
  limit: number
  offset: number
}

export type SubscriptionFilterInput = {
  search?: unknown
  planId?: unknown
  status?: unknown
  limit?: unknown
  offset?: unknown
}

export type SubscriptionListResult = {
  subscriptions: SubscriptionListItem[]
  totalCount: number
}
