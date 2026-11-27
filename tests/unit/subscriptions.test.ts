import { describe, expect, it } from 'vitest'
import {
  subscriptionCancelSchema,
  subscriptionCreateSchema,
  subscriptionPlanSchema,
  subscriptionRenewSchema,
} from '../../src/features/subscriptions/schemas/subscription-schemas.js'
import {
  computeRenewalStartDate,
  computeSubscriptionEndDate,
  deriveSubscriptionStatus,
} from '../../src/features/subscriptions/services/subscription-dates.js'

const validPlan = {
  name: 'Monthly',
  description: 'Access for one month',
  price: 250,
  duration_days: 30,
}

describe('subscription schemas', () => {
  it('accepts a valid plan and rejects invalid price precision or duration', () => {
    expect(subscriptionPlanSchema.safeParse(validPlan).success).toBe(true)
    expect(subscriptionPlanSchema.safeParse({ ...validPlan, price: 0 }).success).toBe(false)
    expect(subscriptionPlanSchema.safeParse({ ...validPlan, price: 250.125 }).success).toBe(false)
    expect(subscriptionPlanSchema.safeParse({ ...validPlan, duration_days: 1.5 }).success).toBe(false)
    expect(subscriptionPlanSchema.safeParse({ ...validPlan, is_active: false }).success).toBe(false)
  })

  it('requires a selected member, a plan, and a valid start date', () => {
    const validSubscription = {
      member_id: 'a7dcf8dc-34ce-464d-9f4b-759e080b0309',
      plan_id: '61a64d19-2055-4c64-b28b-70ef21f790dd',
      start_date: '2026-01-01',
    }

    expect(subscriptionCreateSchema.safeParse(validSubscription).success).toBe(true)
    expect(subscriptionCreateSchema.safeParse({ ...validSubscription, start_date: '2026-02-31' }).success).toBe(false)
    expect(subscriptionCreateSchema.safeParse({ ...validSubscription, member_id: '' }).success).toBe(false)
    expect(subscriptionCreateSchema.safeParse({ ...validSubscription, role: 'owner' }).success).toBe(false)
    expect(subscriptionRenewSchema.safeParse({ plan_id: validSubscription.plan_id }).success).toBe(true)
    expect(subscriptionRenewSchema.safeParse({ plan_id: '' }).success).toBe(false)
    expect(subscriptionCancelSchema.safeParse({ cancel_reason: 'Customer request' }).success).toBe(true)
    expect(subscriptionCancelSchema.safeParse({ cancel_reason: 'x'.repeat(501) }).success).toBe(false)
  })
})

describe('subscription date rules', () => {
  it('computes the exclusive end boundary from the plan duration', () => {
    expect(computeSubscriptionEndDate('2026-01-01', 30)).toBe('2026-01-31')
    expect(() => computeSubscriptionEndDate('2026-01-01', 0)).toThrow(RangeError)
    expect(() => computeSubscriptionEndDate('2026-02-31', 30)).toThrow(RangeError)
  })

  it('derives cancelled and expired statuses from the server date boundary', () => {
    expect(deriveSubscriptionStatus('cancelled', '2026-12-01', '2026-01-01')).toBe('cancelled')
    expect(deriveSubscriptionStatus('active', '2026-01-01', '2026-01-01')).toBe('expired')
    expect(deriveSubscriptionStatus('active', '2026-01-02', '2026-01-01')).toBe('active')
    expect(deriveSubscriptionStatus('expired', '2026-12-01', '2026-01-01')).toBe('expired')
  })

  it('continues an unexpired period or starts an expired renewal today', () => {
    expect(computeRenewalStartDate('2026-02-01', '2026-01-15')).toBe('2026-02-01')
    expect(computeRenewalStartDate('2026-01-01', '2026-01-15')).toBe('2026-01-15')
    expect(computeRenewalStartDate('2026-01-15', '2026-01-15')).toBe('2026-01-15')
  })
})
