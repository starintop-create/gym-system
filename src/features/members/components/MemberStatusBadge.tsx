import { useTranslation } from 'react-i18next'
import type { AccountStatus } from '../types'

const statusClassNames: Record<AccountStatus, string> = {
  active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  suspended: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  deactivated: 'bg-muted text-muted-foreground',
}

export function MemberStatusBadge({ status }: { status: AccountStatus }) {
  const { t } = useTranslation('members')

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClassNames[status]}`}>
      {t(`status.${status}`)}
    </span>
  )
}
