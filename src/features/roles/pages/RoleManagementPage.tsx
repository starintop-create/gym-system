import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { AdminAccountsPanel } from '../components/AdminAccountsPanel'
import { AdminPermissionsMatrix } from '../components/AdminPermissionsMatrix'
import {
  fetchAdminPermissions,
  fetchManagedUsers,
  fetchPermissionCatalog,
  fetchRoles,
  saveAdminPermissions,
  setAdminAssignment,
  type ManagedUser,
} from '../services/role-service'

type RoleManagementTab = 'accounts' | 'permissions'

export function RoleManagementPage() {
  const { t } = useTranslation('roles')
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<RoleManagementTab>('accounts')
  const [permissionDraft, setPermissionDraft] = useState<Set<string> | null>(null)
  const [notice, setNotice] = useState<{ text: string; tone: 'error' | 'success' } | null>(null)

  const rolesQuery = useQuery({ queryKey: ['roles', 'catalog'], queryFn: fetchRoles })
  const usersQuery = useQuery({ queryKey: ['roles', 'managed-users'], queryFn: fetchManagedUsers })
  const permissionCatalogQuery = useQuery({
    queryKey: ['roles', 'permission-catalog'],
    queryFn: fetchPermissionCatalog,
  })
  const adminPermissionsQuery = useQuery({
    queryKey: ['roles', 'admin-permissions'],
    queryFn: fetchAdminPermissions,
  })

  const selectedPermissions = useMemo(
    () => new Set(permissionDraft ?? adminPermissionsQuery.data ?? []),
    [adminPermissionsQuery.data, permissionDraft],
  )
  const originalPermissions = useMemo(
    () => new Set(adminPermissionsQuery.data ?? []),
    [adminPermissionsQuery.data],
  )
  const isDirty = selectedPermissions.size !== originalPermissions.size
    || [...selectedPermissions].some((permission) => !originalPermissions.has(permission))

  const invalidateRoles = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['roles', 'managed-users'] }),
      queryClient.invalidateQueries({ queryKey: ['roles', 'admin-permissions'] }),
    ])
  }

  const assignmentMutation = useMutation({
    mutationFn: ({ userId, assignAdmin }: { userId: string; assignAdmin: boolean }) => setAdminAssignment(userId, assignAdmin),
    onSuccess: invalidateRoles,
  })
  const permissionsMutation = useMutation({
    mutationFn: saveAdminPermissions,
    onSuccess: invalidateRoles,
  })

  const loading = rolesQuery.isPending
    || usersQuery.isPending
    || permissionCatalogQuery.isPending
    || adminPermissionsQuery.isPending
  const hasError = rolesQuery.isError
    || usersQuery.isError
    || permissionCatalogQuery.isError
    || adminPermissionsQuery.isError

  if (loading) return <LoadingState label={t('loading')} />
  if (hasError) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <Feedback role="alert" tone="error">{t('loadFailed')}</Feedback>
      </div>
    )
  }

  const roles = rolesQuery.data ?? []
  const users = usersQuery.data ?? []
  const catalog = permissionCatalogQuery.data ?? []
  const roleKeys = new Set(roles.map((role) => role.role_key))

  function togglePermission(permissionKey: string) {
    setNotice(null)
    const next = new Set(selectedPermissions)
    if (next.has(permissionKey)) next.delete(permissionKey)
    else next.add(permissionKey)
    setPermissionDraft(next)
  }

  async function toggleAdmin(user: ManagedUser) {
    const assignAdmin = !user.is_admin
    if (!window.confirm(t(assignAdmin ? 'confirmAssignAdmin' : 'confirmRemoveAdmin', { name: user.full_name }))) {
      return
    }

    setNotice(null)
    try {
      await assignmentMutation.mutateAsync({ userId: user.user_id, assignAdmin })
      setNotice({ text: t(assignAdmin ? 'adminAssigned' : 'adminRemoved'), tone: 'success' })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Admin role assignment failed:', error)
      setNotice({ text: t('saveFailed'), tone: 'error' })
    }
  }

  async function savePermissions() {
    if (!window.confirm(t('confirmSavePermissions'))) return
    setNotice(null)
    try {
      await permissionsMutation.mutateAsync([...selectedPermissions])
      setPermissionDraft(null)
      setNotice({ text: t('permissionsSaved'), tone: 'success' })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Admin permissions update failed:', error)
      setNotice({ text: t('saveFailed'), tone: 'error' })
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
      <h1 className="text-2xl font-semibold">{t('title')}</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{t('description')}</p>

      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        {(['owner', 'admin', 'member'] as const).map((roleKey) => (
          <article className="rounded-xl border border-border bg-card p-4" key={roleKey}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">{t(`roleNames.${roleKey}`)}</h2>
              {roleKey === 'owner' && <span className="rounded-full bg-muted px-2 py-1 text-xs">{t('protected')}</span>}
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{t(`roleDescriptions.${roleKey}`)}</p>
            {!roleKeys.has(roleKey) && <p className="mt-2 text-xs text-red-700">{t('roleMissing')}</p>}
          </article>
        ))}
      </div>

      <div className="mt-8 border-b border-border" role="tablist" aria-label={t('sections')}>
        <Button
          aria-controls="admin-accounts-panel"
          aria-selected={tab === 'accounts'}
          onClick={() => setTab('accounts')}
          role="tab"
          type="button"
          variant={tab === 'accounts' ? 'default' : 'ghost'}
        >
          {t('accountsTab')}
        </Button>
        <Button
          aria-controls="admin-permissions-panel"
          aria-selected={tab === 'permissions'}
          className="ms-2"
          onClick={() => setTab('permissions')}
          role="tab"
          type="button"
          variant={tab === 'permissions' ? 'default' : 'ghost'}
        >
          {t('permissionsTab')}
        </Button>
      </div>

      {notice && <div className="mt-5"><Feedback tone={notice.tone}>{notice.text}</Feedback></div>}

      {tab === 'accounts' ? (
        <div className="mt-6" id="admin-accounts-panel" role="tabpanel">
          <h2 className="mb-4 text-lg font-semibold">{t('accountsTitle')}</h2>
          <AdminAccountsPanel
            isUpdating={assignmentMutation.isPending}
            onToggleAdmin={(user) => void toggleAdmin(user)}
            users={users}
          />
        </div>
      ) : (
        <div className="mt-6" id="admin-permissions-panel" role="tabpanel">
          <h2 className="mb-4 text-lg font-semibold">{t('permissionsTitle')}</h2>
          <AdminPermissionsMatrix
            catalog={catalog}
            isDirty={isDirty}
            isSaving={permissionsMutation.isPending}
            onReset={() => setPermissionDraft(null)}
            onSave={() => void savePermissions()}
            onToggle={togglePermission}
            selected={selectedPermissions}
          />
        </div>
      )}
    </section>
  )
}
