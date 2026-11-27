import { UserRoundCog } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { ManagedUser } from '../services/role-service'

interface AdminAccountsPanelProps {
  users: ManagedUser[]
  isUpdating: boolean
  onToggleAdmin: (user: ManagedUser) => void
}

export function AdminAccountsPanel({ users, isUpdating, onToggleAdmin }: AdminAccountsPanelProps) {
  const { t } = useTranslation('roles')

  if (users.length === 0) {
    return <p className="rounded-xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">{t('noAccounts')}</p>
  }

  return (
    <ul className="divide-y divide-border rounded-xl border border-border">
      {users.map((user) => (
        <li className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between" key={user.user_id}>
          <div className="flex items-start gap-3">
            <span className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserRoundCog aria-hidden="true" className="size-4" />
            </span>
            <div>
              <p className="font-medium">{user.full_name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{user.phone || t('noPhone')}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {user.is_admin ? t('roleNames.admin') : t('roleNames.member')}
              </p>
            </div>
          </div>
          <Button
            disabled={isUpdating}
            onClick={() => onToggleAdmin(user)}
            size="sm"
            type="button"
            variant={user.is_admin ? 'outline' : 'default'}
          >
            {t(user.is_admin ? 'removeAdmin' : 'assignAdmin')}
          </Button>
        </li>
      ))}
    </ul>
  )
}
