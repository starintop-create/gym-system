import { describe, expect, it } from 'vitest'
import { memberCreateSchema, memberUpdateSchema } from '../../src/features/members/schemas/member-schemas.js'
import { normalizeMemberFilters } from '../../src/features/members/services/member-filters.js'

const validCreate = {
  full_name: 'Alex Member',
  phone: '+1 (555) 010-2000',
  email: 'alex@example.com',
  password: 'strong-pass-2026',
  confirmPassword: 'strong-pass-2026',
}

describe('member form schemas', () => {
  it('accepts valid create and update details', () => {
    expect(memberCreateSchema.safeParse(validCreate).success).toBe(true)
    expect(memberUpdateSchema.safeParse({ full_name: validCreate.full_name, phone: validCreate.phone }).success).toBe(true)
  })

  it('rejects invalid member details and extra role fields', () => {
    expect(memberCreateSchema.safeParse({ ...validCreate, full_name: 'A' }).success).toBe(false)
    expect(memberUpdateSchema.safeParse({ full_name: 'Alex Member', phone: '12' }).success).toBe(false)
    expect(memberCreateSchema.safeParse({ ...validCreate, email: 'invalid' }).success).toBe(false)
    expect(memberCreateSchema.safeParse({ ...validCreate, password: 'short' }).success).toBe(false)
    expect(memberCreateSchema.safeParse({ ...validCreate, confirmPassword: 'different' }).success).toBe(false)
    expect(memberCreateSchema.safeParse({ ...validCreate, role: 'owner' }).success).toBe(false)
    expect(memberUpdateSchema.safeParse({ full_name: 'Alex Member', phone: validCreate.phone, role: 'admin' }).success).toBe(false)
  })
})

describe('member filter normalization', () => {
  it('trims search and retains only allowlisted status and role values', () => {
    expect(normalizeMemberFilters({
      search: '  alex@example.com  ',
      status: 'suspended',
      role: 'admin',
      limit: 20,
      offset: 0,
    })).toEqual({
      search: 'alex@example.com',
      status: 'suspended',
      role: 'admin',
      limit: 20,
      offset: 0,
    })

    expect(normalizeMemberFilters({
      search: '  ',
      status: 'locked',
      role: 'superuser',
    })).toMatchObject({ search: null, status: null, role: null })
  })

  it('clamps limits and keeps offsets non-negative integers', () => {
    expect(normalizeMemberFilters({ limit: 0, offset: -9 })).toMatchObject({ limit: 1, offset: 0 })
    expect(normalizeMemberFilters({ limit: 1000, offset: 2.8 })).toMatchObject({ limit: 100, offset: 2 })
    expect(normalizeMemberFilters({ limit: Number.NaN, offset: Number.POSITIVE_INFINITY }))
      .toMatchObject({ limit: 20, offset: 0 })
    expect(normalizeMemberFilters({ limit: Symbol('invalid'), offset: null }))
      .toMatchObject({ limit: 20, offset: 0 })
  })
})
