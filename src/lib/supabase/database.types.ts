type Table<Row, Insert, Update> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export type ProfileRow = {
  id: string
  full_name: string
  phone: string
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        ProfileRow,
        Pick<ProfileRow, 'id' | 'full_name' | 'phone'> & Partial<Pick<ProfileRow, 'avatar_url' | 'created_at' | 'updated_at'>>,
        Partial<Pick<ProfileRow, 'full_name' | 'phone' | 'avatar_url'>>
      >
      roles: Table<
        { id: string; role_key: 'owner' | 'admin' | 'member'; created_at: string },
        { id?: string; role_key: 'owner' | 'admin' | 'member'; created_at?: string },
        { role_key?: 'owner' | 'admin' | 'member' }
      >
      permissions: Table<
        { id: string; permission_key: string; feature_key: string; admin_assignable: boolean; created_at: string },
        { id?: string; permission_key: string; feature_key: string; admin_assignable?: boolean; created_at?: string },
        { permission_key?: string; feature_key?: string; admin_assignable?: boolean }
      >
      user_roles: Table<
        { user_id: string; role_id: string; assigned_by: string | null; created_at: string },
        { user_id: string; role_id: string; assigned_by?: string | null; created_at?: string },
        { assigned_by?: string | null }
      >
      role_permissions: Table<
        { role_id: string; permission_id: string; created_at: string },
        { role_id: string; permission_id: string; created_at?: string },
        never
      >
    }
    Views: Record<string, never>
    Functions: {
      get_my_permissions: {
        Args: Record<PropertyKey, never>
        Returns: { permission_key: string }[]
      }
      get_admin_permissions: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_role_management_users: {
        Args: Record<PropertyKey, never>
        Returns: { user_id: string; full_name: string; phone: string; is_admin: boolean }[]
      }
      set_admin_assignment: {
        Args: { target_user_id: string; assign_admin: boolean }
        Returns: undefined
      }
      set_admin_permissions: {
        Args: { selected_permission_keys: string[] }
        Returns: undefined
      }
      has_permission: {
        Args: { required_permission: string }
        Returns: boolean
      }
      is_owner: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
