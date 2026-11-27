export const permissionKeys = [
  'members.view',
  'members.create',
  'members.update',
  'members.delete',
  'subscriptions.view',
  'subscriptions.create',
  'subscriptions.renew',
  'subscriptions.cancel',
  'payments.view',
  'payments.create',
  'announcements.view',
  'announcements.create',
  'announcements.update',
  'announcements.delete',
  'notifications.view',
  'notifications.manage',
  'roles.view',
  'roles.manage',
  'permissions.view',
  'permissions.manage',
  'reports.view',
  'audit_logs.view',
  'settings.view',
  'settings.manage',
] as const

export type PermissionKey = (typeof permissionKeys)[number]

export const permissionGroups = [
  { key: 'members', permissions: ['members.view', 'members.create', 'members.update', 'members.delete'] },
  { key: 'subscriptions', permissions: ['subscriptions.view', 'subscriptions.create', 'subscriptions.renew', 'subscriptions.cancel'] },
  { key: 'payments', permissions: ['payments.view', 'payments.create'] },
  { key: 'announcements', permissions: ['announcements.view', 'announcements.create', 'announcements.update', 'announcements.delete'] },
  { key: 'notifications', permissions: ['notifications.view', 'notifications.manage'] },
  { key: 'roles', permissions: ['roles.view', 'roles.manage'] },
  { key: 'permissions', permissions: ['permissions.view', 'permissions.manage'] },
  { key: 'reports', permissions: ['reports.view'] },
  { key: 'audit_logs', permissions: ['audit_logs.view'] },
  { key: 'settings', permissions: ['settings.view', 'settings.manage'] },
] as const satisfies readonly {
  key: string
  permissions: readonly PermissionKey[]
}[]

export function hasPermission(
  permissions: ReadonlySet<string>,
  requiredPermission: PermissionKey,
) {
  return permissions.has(requiredPermission)
}

export type RouteAccessDecision = 'loading' | 'login' | 'error' | 'allow' | 'denied'

export function resolveRouteAccess(input: {
  loading: boolean
  authenticated: boolean
  permissionError: boolean
  permissionGranted: boolean
}): RouteAccessDecision {
  if (input.loading) return 'loading'
  if (!input.authenticated) return 'login'
  if (input.permissionError) return 'error'
  return input.permissionGranted ? 'allow' : 'denied'
}
