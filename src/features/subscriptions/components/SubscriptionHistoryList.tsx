import { format, parseISO } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import { useTranslation } from 'react-i18next'
import type { SubscriptionHistoryItem } from '../types'
import { SubscriptionStatusBadge } from './SubscriptionStatusBadge'

export function SubscriptionHistoryList({ history }: { history: SubscriptionHistoryItem[] }) {
  const { i18n, t } = useTranslation('subscriptions')
  const dateLocale = i18n.language.startsWith('ar') ? ar : enUS
  const numberLocale = i18n.language.startsWith('ar') ? 'ar-EG' : 'en-EG'
  const displayDate = (value: string) => format(parseISO(value), 'PP', { locale: dateLocale })
  const displayPrice = (value: number) => new Intl.NumberFormat(numberLocale, {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 2,
  }).format(value)

  if (!history.length) return <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t('history.empty')}</p>

  return (
    <div className="space-y-3">
      {history.map((item) => (
        <article className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4" key={item.id}>
          <div>
            <h3 className="font-semibold">{item.plan_name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{displayPrice(item.plan_price)} · {t('plans.durationDays', { count: item.duration_days })}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{t('history.period')}</p>
            <p className="mt-1 text-sm">{displayDate(item.start_date)} – {displayDate(item.end_date)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{t('history.status')}</p>
            <div className="mt-1"><SubscriptionStatusBadge status={item.status} /></div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{t('history.createdBy')}</p>
            <p className="mt-1 text-sm">{item.created_by_name ?? t('notAvailable')}</p>
          </div>
          {item.cancel_reason && (
            <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-4">
              {t('history.cancelReason')}: {item.cancel_reason === 'replaced_by_new_subscription' ? t('history.replaced') : item.cancel_reason}
            </p>
          )}
        </article>
      ))}
    </div>
  )
}
