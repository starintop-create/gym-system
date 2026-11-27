import { describe, expect, it } from 'vitest'
import { hasPermission, resolveRouteAccess } from '../../src/lib/permissions.js'

describe('route authorization decisions', () => {
  it('keeps routes loading until session restoration completes', () => {
    expect(resolveRouteAccess({
      loading: true,
      authenticated: false,
      permissionError: false,
      permissionGranted: false,
    })).toBe('loading')
  })

  it('sends unauthenticated visitors to login', () => {
    expect(resolveRouteAccess({
      loading: false,
      authenticated: false,
      permissionError: false,
      permissionGranted: false,
    })).toBe('login')
  })

  it('fails closed when permission data cannot be verified', () => {
    expect(resolveRouteAccess({
      loading: false,
      authenticated: true,
      permissionError: true,
      permissionGranted: false,
    })).toBe('error')
    expect(resolveRouteAccess({
      loading: false,
      authenticated: true,
      permissionError: false,
      permissionGranted: false,
    })).toBe('denied')
  })

  it('allows an Admin only when the requested permission is present', () => {
    const adminPermissions = new Set(['members.view'])
    expect(hasPermission(adminPermissions, 'members.view')).toBe(true)
    expect(hasPermission(adminPermissions, 'members.delete')).toBe(false)
    expect(resolveRouteAccess({
      loading: false,
      authenticated: true,
      permissionError: false,
      permissionGranted: hasPermission(adminPermissions, 'members.view'),
    })).toBe('allow')
  })

  it('allows Owner-only UI only when the protected permission exists', () => {
    const memberPermissions = new Set(['announcements.view'])
    const ownerPermissions = new Set(['roles.manage', 'permissions.manage'])
    expect(hasPermission(memberPermissions, 'roles.manage')).toBe(false)
    expect(hasPermission(ownerPermissions, 'roles.manage')).toBe(true)
    expect(resolveRouteAccess({
      loading: false,
      authenticated: true,
      permissionError: false,
      permissionGranted: hasPermission(ownerPermissions, 'roles.manage'),
    })).toBe('allow')
  })
})
