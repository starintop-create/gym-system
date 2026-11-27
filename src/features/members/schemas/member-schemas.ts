import { z } from 'zod'

const memberName = z.string().trim().min(2, { message: 'full_name' }).max(120, { message: 'full_name' })
const memberPhone = z.string().trim().regex(/^\+?[0-9\s()-]{7,32}$/, { message: 'phone' })

export const memberUpdateSchema = z.object({
  full_name: memberName,
  phone: memberPhone,
}).strict()

export const memberCreateSchema = z.object({
  full_name: memberName,
  phone: memberPhone,
  email: z.string().trim().email({ message: 'email' }).max(254, { message: 'email' }),
  password: z.string().min(8, { message: 'password' }).max(72, { message: 'password' }),
  confirmPassword: z.string().min(1, { message: 'required' }),
}).strict().refine((values) => values.password === values.confirmPassword, {
  path: ['confirmPassword'],
  message: 'passwordMismatch',
})

export type MemberCreateFormValues = z.infer<typeof memberCreateSchema>
export type MemberUpdateFormValues = z.infer<typeof memberUpdateSchema>
