import { format, parseISO } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { SubscriptionListItem } from '../types'
import { SubscriptionStatusBadge } from './SubscriptionStatusBadge'

export function SubscriptionList({ subscriptions }: { subscriptions: SubscriptionListItem[] }) {
  const { i18n, t } = useTranslation('subscriptions')
  const locale = i18n.language.startsWith('ar') ? ar : enUS
  const displayDate = (value: string) => format(parseISO(value), 'PP', { locale })

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[760px] divide-y divide-border text-start text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th className="px-4 py-3 font-medium">{t('list.member')}</th>
            <th className="px-4 py-3 font-medium">{t('list.plan')}</th>
            <th className="px-4 py-3 font-medium">{t('list.period')}</th>
            <th className="px-4 py-3 font-medium">{t('list.status')}</th>
            <th className="px-4 py-3 font-medium">{t('list.createdBy')}</th>
            <th className="px-4 py-3 font-medium">{t('list.actions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {subscriptions.map((subscription) => (
            <tr className="bg-card" key={subscription.id}>
              <td className="px-4 py-3">
                <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/admin/subscriptions/member/${subscription.member_id}`}>
                  {subscription.member_name}
                </Link>
                {subscription.member_email && <p className="mt-1 text-xs text-muted-foreground">{subscription.member_email}</p>}
              </td>
              <td className="px-4 py-3">{subscription.plan_name}</td>
              <td className="px-4 py-3">{displayDate(subscription.start_date)} – {displayDate(subscription.end_date)}</td>
              <td className="px-4 py-3"><SubscriptionStatusBadge status={subscription.status} /></td>
              <td className="px-4 py-3">{subscription.created_by_name ?? t('notAvailable')}</td>
              <td className="px-4 py-3">
                <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/admin/subscriptions/${subscription.id}`}>
                  {t('list.viewDetails')}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
