import { isValid, parseISO } from 'date-fns'
import { z } from 'zod'

const planName = z.string().trim().min(2, { message: 'name' }).max(120, { message: 'name' })
const planDescription = z.string().trim().max(1000, { message: 'description' })
const planPrice = z.number()
  .positive({ message: 'price' })
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8, { message: 'priceDecimals' })
const planDuration = z.number().int({ message: 'duration' }).positive({ message: 'duration' })
const dateOnly = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'date' })
  .refine((value) => isValid(parseISO(value)), { message: 'date' })

export const subscriptionPlanSchema = z.object({
  name: planName,
  description: planDescription,
  price: planPrice,
  duration_days: planDuration,
}).strict()

export const subscriptionCreateSchema = z.object({
  member_id: z.string().uuid({ message: 'member' }),
  plan_id: z.string().uuid({ message: 'plan' }),
  start_date: dateOnly,
}).strict()

export const subscriptionRenewSchema = z.object({
  plan_id: z.string().uuid({ message: 'plan' }),
}).strict()

export const subscriptionCancelSchema = z.object({
  cancel_reason: z.string().trim().max(500, { message: 'cancelReason' }),
}).strict()

export type SubscriptionPlanFormValues = z.infer<typeof subscriptionPlanSchema>
export type SubscriptionCreateFormValues = z.infer<typeof subscriptionCreateSchema>
export type SubscriptionRenewFormValues = z.infer<typeof subscriptionRenewSchema>
export type SubscriptionCancelFormValues = z.infer<typeof subscriptionCancelSchema>
