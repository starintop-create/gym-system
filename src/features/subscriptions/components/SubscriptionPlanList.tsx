import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { SubscriptionPlan } from '../types'

interface SubscriptionPlanListProps {
  plans: SubscriptionPlan[]
  canManage: boolean
  pendingPlanId?: string
  onToggleActive: (plan: SubscriptionPlan) => void
}

export function SubscriptionPlanList({
  plans,
  canManage,
  pendingPlanId,
  onToggleActive,
}: SubscriptionPlanListProps) {
  const { i18n, t } = useTranslation('subscriptions')
  const locale = i18n.language.startsWith('ar') ? 'ar-EG' : 'en-EG'
  const formatPrice = (price: number) => new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 2,
  }).format(price)

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {plans.map((plan) => (
        <article className="space-y-4 rounded-2xl border border-border bg-card p-5" key={plan.id}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">{plan.name}</h3>
              <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                plan.is_active ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' : 'bg-muted text-muted-foreground'
              }`}>
                {plan.is_active ? t('plans.active') : t('plans.inactive')}
              </span>
            </div>
            <p className="font-semibold">{formatPrice(plan.price)}</p>
          </div>
          {plan.description && <p className="text-sm leading-6 text-muted-foreground">{plan.description}</p>}
          <p className="text-sm text-muted-foreground">{t('plans.durationDays', { count: plan.duration_days })}</p>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link to={`/admin/plans/${plan.id}`}>{t('plans.edit')}</Link>
              </Button>
              <Button
                disabled={pendingPlanId === plan.id}
                onClick={() => onToggleActive(plan)}
                type="button"
                variant="outline"
              >
                {plan.is_active ? t('plans.deactivate') : t('plans.activate')}
              </Button>
            </div>
          )}
        </article>
      ))}
    </div>
  )
}
