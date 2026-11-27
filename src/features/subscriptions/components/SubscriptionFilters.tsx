import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { subscriptionStatuses, type SubscriptionPlan, type SubscriptionStatus } from '../types'

export type SubscriptionFilterFormValues = {
  search: string
  planId: string
  status: string
}

interface SubscriptionFiltersProps {
  values: SubscriptionFilterFormValues
  plans: SubscriptionPlan[]
  onChange: (values: SubscriptionFilterFormValues) => void
  onApply: () => void
  onClear: () => void
}

export function SubscriptionFilters({ values, plans, onChange, onApply, onClear }: SubscriptionFiltersProps) {
  const { t } = useTranslation('subscriptions')

  return (
    <form
      className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,2fr)_1fr_1fr_auto_auto]"
      onSubmit={(event) => {
        event.preventDefault()
        onApply()
      }}
    >
      <label className="space-y-1.5 text-sm font-medium">
        <span>{t('filters.memberSearch')}</span>
        <input
          className="h-10 w-full rounded-lg border border-border bg-background px-3 font-normal text-foreground"
          onChange={(event) => onChange({ ...values, search: event.target.value })}
          type="search"
          value={values.search}
        />
      </label>
      <label className="space-y-1.5 text-sm font-medium">
        <span>{t('filters.plan')}</span>
        <select
          className="h-10 w-full rounded-lg border border-border bg-background px-3 font-normal text-foreground"
          onChange={(event) => onChange({ ...values, planId: event.target.value })}
          value={values.planId}
        >
          <option value="">{t('filters.allPlans')}</option>
          {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
        </select>
      </label>
      <label className="space-y-1.5 text-sm font-medium">
        <span>{t('filters.status')}</span>
        <select
          className="h-10 w-full rounded-lg border border-border bg-background px-3 font-normal text-foreground"
          onChange={(event) => onChange({ ...values, status: event.target.value })}
          value={values.status}
        >
          <option value="">{t('filters.allStatuses')}</option>
          {subscriptionStatuses.map((status: SubscriptionStatus) => (
            <option key={status} value={status}>{t(`status.${status}`)}</option>
          ))}
        </select>
      </label>
      <Button className="self-end" type="submit">{t('filters.apply')}</Button>
      <Button className="self-end" onClick={onClear} type="button" variant="outline">{t('filters.clear')}</Button>
    </form>
  )
}
