import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { hasPermission } from '@/lib/permissions'
import { SubscriptionPlanList } from '../components/SubscriptionPlanList'
import { getSubscriptionErrorKey, fetchSubscriptionPlans, setSubscriptionPlanActive } from '../services/subscription-service'
import type { SubscriptionPlan } from '../types'

export function SubscriptionPlansPage() {
  const { t } = useTranslation('subscriptions')
  const { permissions } = useAuth()
  const canManage = hasPermission(permissions, 'subscriptions.create')
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<{ key: string; tone: 'error' | 'success' } | null>(null)
  const plansQuery = useQuery({
    queryKey: ['subscriptions', 'plans', true],
    queryFn: () => fetchSubscriptionPlans(true),
  })
  const toggleMutation = useMutation({
    mutationFn: ({ planId, isActive }: { planId: string; isActive: boolean }) => setSubscriptionPlanActive(planId, isActive),
  })

  if (plansQuery.isPending) return <LoadingState label={t('loading')} />

  async function togglePlan(plan: SubscriptionPlan) {
    const nextActive = !plan.is_active
    if (!window.confirm(t(nextActive ? 'plans.confirmActivate' : 'plans.confirmDeactivate', { name: plan.name }))) return
    setNotice(null)
    try {
      await toggleMutation.mutateAsync({ planId: plan.id, isActive: nextActive })
      await queryClient.invalidateQueries({ queryKey: ['subscriptions', 'plans'] })
      setNotice({ key: 'plans.statusSaved', tone: 'success' })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Subscription plan status update failed:', error)
      setNotice({ key: getSubscriptionErrorKey(error), tone: 'error' })
    }
  }

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t('plans.title')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('plans.description')}</p>
        </div>
        {canManage && (
          <Button asChild>
            <Link to="/admin/plans/new">{t('plans.add')}</Link>
          </Button>
        )}
      </header>

      {notice && <Feedback role={notice.tone === 'error' ? 'alert' : 'status'} tone={notice.tone}>{t(notice.key)}</Feedback>}
      {plansQuery.isError && <Feedback role="alert" tone="error">{t(getSubscriptionErrorKey(plansQuery.error))}</Feedback>}
      {plansQuery.isSuccess && plansQuery.data.length === 0
        ? <Feedback>{t('plans.empty')}</Feedback>
        : plansQuery.isSuccess && (
          <SubscriptionPlanList
            canManage={canManage}
            onToggleActive={(plan) => void togglePlan(plan)}
            pendingPlanId={toggleMutation.isPending ? toggleMutation.variables?.planId : undefined}
            plans={plansQuery.data}
          />
        )}
    </section>
  )
}
