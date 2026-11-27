import { getSupabaseClient } from '@/lib/supabase/client'

export type PermissionDefinition = {
  permission_key: string
  feature_key: string
  admin_assignable: boolean
}

export type ManagedUser = {
  user_id: string
  full_name: string
  phone: string
  is_admin: boolean
}

export async function fetchPermissionCatalog(): Promise<PermissionDefinition[]> {
  const { data, error } = await getSupabaseClient()
    .from('permissions')
    .select('permission_key, feature_key, admin_assignable')
    .order('feature_key')
    .order('permission_key')

  if (error) throw error
  return data
}

export async function fetchRoles() {
  const { data, error } = await getSupabaseClient()
    .from('roles')
    .select('id, role_key')
    .order('role_key')

  if (error) throw error
  return data
}

export async function fetchManagedUsers(): Promise<ManagedUser[]> {
  const { data, error } = await getSupabaseClient().rpc('get_role_management_users')
  if (error) throw error
  return data
}

export async function fetchAdminPermissions() {
  const { data, error } = await getSupabaseClient().rpc('get_admin_permissions')
  if (error) throw error
  return data
}

export async function setAdminAssignment(userId: string, assignAdmin: boolean) {
  const { error } = await getSupabaseClient().rpc('set_admin_assignment', {
    target_user_id: userId,
    assign_admin: assignAdmin,
  })
  if (error) throw error
}

export async function saveAdminPermissions(permissionKeys: string[]) {
  const { error } = await getSupabaseClient().rpc('set_admin_permissions', {
    selected_permission_keys: permissionKeys,
  })
  if (error) throw error
}
