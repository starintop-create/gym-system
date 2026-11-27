import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { permissionGroups } from '@/lib/permissions'
import type { PermissionDefinition } from '../services/role-service'

interface AdminPermissionsMatrixProps {
  catalog: PermissionDefinition[]
  selected: ReadonlySet<string>
  isSaving: boolean
  isDirty: boolean
  onToggle: (permissionKey: string) => void
  onReset: () => void
  onSave: () => void
}

export function AdminPermissionsMatrix({
  catalog,
  selected,
  isSaving,
  isDirty,
  onToggle,
  onReset,
  onSave,
}: AdminPermissionsMatrixProps) {
  const { t } = useTranslation('roles')
  const assignableKeys = new Set(catalog.filter((permission) => permission.admin_assignable).map((permission) => permission.permission_key))

  return (
    <div>
      <p className="mb-5 text-sm leading-6 text-muted-foreground">{t('adminPermissionDescription')}</p>
      <div className="space-y-5">
        {permissionGroups.map((group) => {
          const visiblePermissions = group.permissions.filter((permission) => assignableKeys.has(permission))
          if (visiblePermissions.length === 0) return null

          return (
            <section aria-labelledby={`permission-group-${group.key}`} className="overflow-hidden rounded-xl border border-border" key={group.key}>
              <h3 className="border-b border-border bg-muted px-4 py-3 text-sm font-semibold" id={`permission-group-${group.key}`}>
                {t(`features.${group.key}`)}
              </h3>
              <div className="divide-y divide-border">
                {visiblePermissions.map((permission) => (
                  <label className="flex cursor-pointer items-start gap-3 p-4" key={permission}>
                    <input
                      checked={selected.has(permission)}
                      className="mt-1 size-4 accent-primary"
                      onChange={() => onToggle(permission)}
                      type="checkbox"
                    />
                    <span>
                      <span className="block text-sm font-medium">{t(`permissionNames.${permission.replace('.', '_')}`)}</span>
                      <span className="mt-1 block text-xs leading-5 text-muted-foreground">{t(`permissionDescriptions.${permission.replace('.', '_')}`)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          )
        })}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button disabled={!isDirty || isSaving} onClick={onSave} type="button">
          {isSaving ? t('saving') : t('savePermissions')}
        </Button>
        <Button disabled={!isDirty || isSaving} onClick={onReset} type="button" variant="outline">
          {t('resetChanges')}
        </Button>
      </div>
    </div>
  )
}
