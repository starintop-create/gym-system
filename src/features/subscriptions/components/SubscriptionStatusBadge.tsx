import { useTranslation } from 'react-i18next'
import type { SubscriptionStatus } from '../types'

const statusClassNames: Record<SubscriptionStatus, string> = {
  active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  expired: 'bg-muted text-muted-foreground',
  cancelled: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
}

export function SubscriptionStatusBadge({ status }: { status: SubscriptionStatus }) {
  const { t } = useTranslation('subscriptions')
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClassNames[status]}`}>
      {t(`status.${status}`)}
    </span>
  )
}
