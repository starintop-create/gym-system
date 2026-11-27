import { describe, expect, it } from 'vitest'
import {
  forgotPasswordSchema,
  loginSchema,
  registrationSchema,
  resetPasswordSchema,
} from '../../src/features/auth/schemas/auth-schemas.js'
import { profileSchema } from '../../src/features/profile/schemas/profile-schema.js'

describe('authentication form schemas', () => {
  const registration = {
    fullName: 'Alex Member',
    phone: '+1 (555) 010-2000',
    email: 'alex@example.com',
    password: 'strong-pass-2026',
    confirmPassword: 'strong-pass-2026',
  }

  it('accepts a valid registration without role input', () => {
    expect(registrationSchema.safeParse(registration).success).toBe(true)
    expect(registrationSchema.safeParse({ ...registration, role: 'owner' }).success).toBe(false)
  })

  it('rejects invalid registration data and mismatched passwords', () => {
    expect(registrationSchema.safeParse({ ...registration, email: 'not-an-email' }).success).toBe(false)
    expect(registrationSchema.safeParse({ ...registration, phone: '12' }).success).toBe(false)
    expect(registrationSchema.safeParse({ ...registration, confirmPassword: 'different' }).success).toBe(false)
  })

  it('validates login and password recovery email', () => {
    expect(loginSchema.safeParse({ email: 'alex@example.com', password: 'x' }).success).toBe(true)
    expect(loginSchema.safeParse({ email: 'broken', password: '' }).success).toBe(false)
    expect(forgotPasswordSchema.safeParse({ email: 'alex@example.com' }).success).toBe(true)
    expect(forgotPasswordSchema.safeParse({ email: 'broken' }).success).toBe(false)
  })

  it('requires matching, sufficiently long recovery passwords', () => {
    expect(resetPasswordSchema.safeParse({
      password: 'strong-pass-2026',
      confirmPassword: 'strong-pass-2026',
    }).success).toBe(true)
    expect(resetPasswordSchema.safeParse({
      password: 'short',
      confirmPassword: 'short',
    }).success).toBe(false)
  })

  it('validates profile updates without exposing role fields', () => {
    expect(profileSchema.safeParse({ full_name: 'Alex Member', phone: '+15550102000' }).success).toBe(true)
    expect(profileSchema.safeParse({ full_name: 'Alex Member', phone: '+15550102000', role: 'owner' }).success).toBe(false)
  })
})
