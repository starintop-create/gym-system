import { addDays, format, isValid, parseISO } from 'date-fns'
import type { SubscriptionStatus } from '../types'

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

function parseDateOnly(value: string) {
  if (!dateOnlyPattern.test(value)) throw new RangeError('Expected an ISO date.')
  const parsed = parseISO(value)
  if (!isValid(parsed)) throw new RangeError('Expected a valid ISO date.')
  return parsed
}

export function todayAsDateString() {
  return format(new Date(), 'yyyy-MM-dd')
}

export function computeSubscriptionEndDate(startDate: string, durationDays: number) {
  if (!Number.isInteger(durationDays) || durationDays <= 0) {
    throw new RangeError('Subscription duration must be a positive integer.')
  }
  return format(addDays(parseDateOnly(startDate), durationDays), 'yyyy-MM-dd')
}

export function deriveSubscriptionStatus(
  storedStatus: SubscriptionStatus,
  endDate: string,
  today: string,
): SubscriptionStatus {
  if (storedStatus === 'cancelled') return 'cancelled'
  parseDateOnly(endDate)
  parseDateOnly(today)
  return storedStatus === 'expired' || endDate <= today ? 'expired' : 'active'
}

export function computeRenewalStartDate(previousEndDate: string, today: string) {
  parseDateOnly(previousEndDate)
  parseDateOnly(today)
  return previousEndDate > today ? previousEndDate : today
}
