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
  account_status: 'active' | 'suspended' | 'deactivated'
  created_at: string
  updated_at: string
}

export type SubscriptionPlanRow = {
  id: string
  name: string
  description: string | null
  price: number
  duration_days: number
  is_active: boolean
  created_at: string
  updated_at: string
  created_by: string
}

export type SubscriptionRow = {
  id: string
  member_id: string
  plan_id: string
  start_date: string
  end_date: string
  status: 'active' | 'expired' | 'cancelled'
  cancelled_at: string | null
  cancel_reason: string | null
  created_by: string
  created_at: string
  updated_at: string
  plan_name_snapshot: string
  plan_price_snapshot: number
  duration_days_snapshot: number
}

export type SubscriptionHistoryRow = {
  id: string
  member_id: string
  member_name: string
  plan_id: string
  plan_name: string
  plan_price: number
  duration_days: number
  start_date: string
  end_date: string
  status: 'active' | 'expired' | 'cancelled'
  cancelled_at: string | null
  cancel_reason: string | null
  created_by_name: string | null
  created_at: string
}

export type Database = {
  public: {
    Tables: {
      subscription_plans: Table<SubscriptionPlanRow, never, never>
      subscriptions: Table<SubscriptionRow, never, never>
      profiles: Table<
        ProfileRow,
        Pick<ProfileRow, 'id' | 'full_name' | 'phone'> & Partial<Pick<ProfileRow, 'avatar_url' | 'account_status' | 'created_at' | 'updated_at'>>,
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
      get_members: {
        Args: {
          search?: string | null
          status?: 'active' | 'suspended' | 'deactivated' | null
          role?: 'owner' | 'admin' | 'member' | null
          limit?: number
          offset?: number
        }
        Returns: {
          user_id: string | null
          full_name: string | null
          phone: string | null
          email: string | null
          roles: string[] | null
          account_status: 'active' | 'suspended' | 'deactivated' | null
          created_at: string | null
          updated_at: string | null
          total_count: number
        }[]
      }
      get_member_detail: {
        Args: { target_user_id: string }
        Returns: {
          user_id: string
          full_name: string
          phone: string
          email: string | null
          roles: string[]
          account_status: 'active' | 'suspended' | 'deactivated'
          created_at: string
          updated_at: string
        }[]
      }
      update_member: {
        Args: { target_user_id: string; member_full_name: string; member_phone: string }
        Returns: undefined
      }
      set_member_status: {
        Args: { target_user_id: string; selected_status: 'active' | 'suspended' | 'deactivated' }
        Returns: undefined
      }
      get_subscription_plans: {
        Args: { p_include_inactive?: boolean }
        Returns: Omit<SubscriptionPlanRow, 'created_by'>[]
      }
      search_subscription_members: {
        Args: { p_search: string }
        Returns: { member_id: string; full_name: string; phone: string; email: string | null }[]
      }
      get_subscriptions: {
        Args: {
          p_search?: string | null
          p_plan_id?: string | null
          p_status?: 'active' | 'expired' | 'cancelled' | null
          p_limit?: number
          p_offset?: number
        }
        Returns: {
          id: string | null
          member_id: string | null
          member_name: string | null
          member_email: string | null
          plan_id: string | null
          plan_name: string | null
          plan_price: number | null
          start_date: string | null
          end_date: string | null
          status: string | null
          created_by_name: string | null
          created_at: string | null
          total_count: number
        }[]
      }
      get_subscription_detail: {
        Args: { p_subscription_id: string }
        Returns: {
          id: string
          member_id: string
          member_name: string
          member_phone: string
          member_email: string | null
          plan_id: string
          plan_name: string
          plan_price: number
          duration_days: number
          start_date: string
          end_date: string
          status: 'active' | 'expired' | 'cancelled'
          cancelled_at: string | null
          cancel_reason: string | null
          created_by: string
          created_by_name: string | null
          created_at: string
          updated_at: string
        }[]
      }
      get_member_subscription_history: {
        Args: { p_member_id: string }
        Returns: SubscriptionHistoryRow[]
      }
      get_my_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: SubscriptionHistoryRow[]
      }
      create_subscription_plan: {
        Args: { p_name: string; p_description: string | null; p_price: number; p_duration_days: number }
        Returns: string
      }
      update_subscription_plan: {
        Args: {
          p_plan_id: string
          p_name: string
          p_description: string | null
          p_price: number
          p_duration_days: number
        }
        Returns: undefined
      }
      set_subscription_plan_active: {
        Args: { p_plan_id: string; p_is_active: boolean }
        Returns: undefined
      }
      create_subscription: {
        Args: {
          p_member_id: string
          p_plan_id: string
          p_start_date: string
          p_replace_existing?: boolean
        }
        Returns: string
      }
      renew_subscription: {
        Args: { p_subscription_id: string; p_plan_id: string }
        Returns: string
      }
      cancel_subscription: {
        Args: { p_subscription_id: string; p_cancel_reason?: string | null }
        Returns: undefined
      }
      refresh_subscription_statuses: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
