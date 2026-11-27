import { z } from 'zod'

export const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^\+?[0-9\s()-]{7,32}$/),
}).strict()

export type ProfileFormValues = z.infer<typeof profileSchema>
