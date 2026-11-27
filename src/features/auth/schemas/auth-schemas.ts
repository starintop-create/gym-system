import { z } from 'zod'

export const registrationSchema = z.object({
  fullName: z.string().trim().min(2, { message: 'fullName' }).max(120, { message: 'fullName' }),
  phone: z.string().trim().regex(/^\+?[0-9\s()-]{7,32}$/, { message: 'phone' }),
  email: z.string().trim().email({ message: 'email' }).max(254, { message: 'email' }),
  password: z.string().min(8, { message: 'password' }).max(72, { message: 'password' }),
  confirmPassword: z.string().min(1, { message: 'required' }),
}).strict().refine((value) => value.password === value.confirmPassword, {
  path: ['confirmPassword'],
  message: 'passwordMismatch',
})

export const loginSchema = z.object({
  email: z.string().trim().email({ message: 'email' }).max(254, { message: 'email' }),
  password: z.string().min(1, { message: 'required' }).max(72, { message: 'password' }),
})

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email({ message: 'email' }).max(254, { message: 'email' }),
})

export const resetPasswordSchema = z.object({
  password: z.string().min(8, { message: 'password' }).max(72, { message: 'password' }),
  confirmPassword: z.string().min(1, { message: 'required' }),
}).refine((value) => value.password === value.confirmPassword, {
  path: ['confirmPassword'],
  message: 'passwordMismatch',
})

export type RegistrationFormValues = z.infer<typeof registrationSchema>
export type LoginFormValues = z.infer<typeof loginSchema>
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
