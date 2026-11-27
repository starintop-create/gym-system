import { zodResolver } from '@hookform/resolvers/zod'
import { format, parseISO } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { hasPermission } from '@/lib/permissions'
import { SubscriptionStatusBadge } from '../components/SubscriptionStatusBadge'
import { subscriptionCancelSchema, subscriptionRenewSchema, type SubscriptionCancelFormValues, type SubscriptionRenewFormValues } from '../schemas/subscription-schemas'
import {
  cancelSubscription,
  fetchSubscriptionDetail,
  fetchSubscriptionPlans,
  getSubscriptionErrorKey,
  renewSubscription,
} from '../services/subscription-service'

export function SubscriptionDetailPage() {
  const { i18n, t } = useTranslation('subscriptions')
  const { id } = useParams()
  const navigate = useNavigate()
  const { permissions } = useAuth()
  const queryClient = useQueryClient()
  const canRenew = hasPermission(permissions, 'subscriptions.renew')
  const canCancel = hasPermission(permissions, 'subscriptions.cancel')
  const [notice, setNotice] = useState<{ key: string; tone: 'error' | 'success' } | null>(null)
  const [renewError, setRenewError] = useState<string | null>(null)
  const detailQuery = useQuery({
    queryKey: ['subscriptions', 'detail', id],
    queryFn: () => id ? fetchSubscriptionDetail(id) : Promise.resolve(null),
    enabled: Boolean(id),
  })
  const plansQuery = useQuery({
    queryKey: ['subscriptions', 'plans', false],
    queryFn: () => fetchSubscriptionPlans(),
    enabled: canRenew,
  })
  const renewForm = useForm<SubscriptionRenewFormValues>({
    resolver: zodResolver(subscriptionRenewSchema),
    defaultValues: { plan_id: '' },
  })
  const cancelForm = useForm<SubscriptionCancelFormValues>({
    resolver: zodResolver(subscriptionCancelSchema),
    defaultValues: { cancel_reason: '' },
  })
  const selectedPlanId = useWatch({ control: renewForm.control, name: 'plan_id' })
  const renewalMutation = useMutation({
    mutationFn: (planId: string) => {
      if (!id) throw new Error('Subscription id is required.')
      return renewSubscription(id, planId)
    },
  })
  const cancelMutation = useMutation({
    mutationFn: (reason: string) => {
      if (!id) throw new Error('Subscription id is required.')
      return cancelSubscription(id, reason)
    },
  })

  useEffect(() => {
    if (plansQuery.data?.length && !renewForm.getValues('plan_id')) {
      renewForm.setValue('plan_id', plansQuery.data[0].id, { shouldValidate: true })
    }
  }, [plansQuery.data, renewForm])

  if (detailQuery.isPending || (canRenew && plansQuery.isPending)) return <LoadingState label={t('loading')} />
  if (detailQuery.isError) {
    return <section className="mx-auto max-w-4xl px-5 py-10 sm:px-8"><Feedback role="alert" tone="error">{t(getSubscriptionErrorKey(detailQuery.error))}</Feedback></section>
  }
  const subscription = detailQuery.data
  if (!subscription) {
    return <section className="mx-auto max-w-4xl space-y-5 px-5 py-10 sm:px-8">
      <Feedback>{t('detail.notFound')}</Feedback>
      <Button asChild variant="outline"><Link to="/admin/subscriptions">{t('detail.back')}</Link></Button>
    </section>
  }

  const currentSubscription = subscription
  const dateLocale = i18n.language.startsWith('ar') ? ar : enUS
  const numberLocale = i18n.language.startsWith('ar') ? 'ar-EG' : 'en-EG'
  const displayDate = (value: string) => format(parseISO(value), 'PP', { locale: dateLocale })
  const displayDateTime = (value: string) => format(new Date(value), 'PPpp', { locale: dateLocale })
  const formatPrice = (price: number) => new Intl.NumberFormat(numberLocale, {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 2,
  }).format(price)
  const displayPrice = formatPrice(subscription.plan_price)
  const renewalPlanId = selectedPlanId || ''
  const canPerformRenewal = canRenew && subscription.status !== 'cancelled' && plansQuery.data && plansQuery.data.length > 0
  const canPerformCancellation = canCancel && subscription.status === 'active'

  async function submitRenewal(values: SubscriptionRenewFormValues) {
    setRenewError(null)
    try {
      const newId = await renewalMutation.mutateAsync(values.plan_id)
      await queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
      navigate(`/admin/subscriptions/${newId}`, { replace: true })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Subscription renewal failed:', error)
      setRenewError(getSubscriptionErrorKey(error))
    }
  }

  async function submitCancellation(values: SubscriptionCancelFormValues) {
    if (!window.confirm(t('detail.confirmCancel', { member: currentSubscription.member_name, plan: currentSubscription.plan_name }))) return
    setNotice(null)
    try {
      await cancelMutation.mutateAsync(values.cancel_reason)
      await queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
      setNotice({ key: 'detail.cancelled', tone: 'success' })
      cancelForm.reset(values)
    } catch (error) {
      if (import.meta.env.DEV) console.error('Subscription cancellation failed:', error)
      setNotice({ key: getSubscriptionErrorKey(error), tone: 'error' })
    }
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6 px-5 py-8 sm:px-8 sm:py-10">
      <header>
        <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" to="/admin/subscriptions">{t('detail.back')}</Link>
        <h1 className="mt-3 text-2xl font-semibold">{t('detail.title')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{currentSubscription.member_name} · {currentSubscription.plan_name}</p>
      </header>

      {notice && <Feedback role={notice.tone === 'error' ? 'alert' : 'status'} tone={notice.tone}>{t(notice.key)}</Feedback>}
      {canRenew && plansQuery.isError && <Feedback role="alert" tone="error">{t(getSubscriptionErrorKey(plansQuery.error))}</Feedback>}
      <article className="grid gap-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 sm:p-7">
        <div><p className="text-sm text-muted-foreground">{t('detail.member')}</p><Link className="mt-1 inline-block font-medium text-primary underline-offset-4 hover:underline" to={`/admin/subscriptions/member/${currentSubscription.member_id}`}>{currentSubscription.member_name}</Link><p className="mt-1 text-sm text-muted-foreground">{currentSubscription.member_phone} · {currentSubscription.member_email ?? t('notAvailable')}</p></div>
        <div><p className="text-sm text-muted-foreground">{t('detail.plan')}</p><p className="mt-1 font-medium">{currentSubscription.plan_name}</p><p className="mt-1 text-sm text-muted-foreground">{displayPrice} · {t('plans.durationDays', { count: currentSubscription.duration_days })}</p></div>
        <div><p className="text-sm text-muted-foreground">{t('detail.period')}</p><p className="mt-1 font-medium">{displayDate(currentSubscription.start_date)} – {displayDate(currentSubscription.end_date)}</p></div>
        <div><p className="text-sm text-muted-foreground">{t('detail.status')}</p><div className="mt-1"><SubscriptionStatusBadge status={currentSubscription.status} /></div></div>
        <div><p className="text-sm text-muted-foreground">{t('detail.createdBy')}</p><p className="mt-1 font-medium">{currentSubscription.created_by_name ?? t('notAvailable')}</p></div>
        <div><p className="text-sm text-muted-foreground">{t('detail.createdAt')}</p><p className="mt-1 font-medium">{displayDateTime(currentSubscription.created_at)}</p></div>
        {currentSubscription.cancelled_at && <div><p className="text-sm text-muted-foreground">{t('detail.cancelledAt')}</p><p className="mt-1 font-medium">{displayDateTime(currentSubscription.cancelled_at)}</p></div>}
        {currentSubscription.cancel_reason && <div className="sm:col-span-2"><p className="text-sm text-muted-foreground">{t('detail.cancelReason')}</p><p className="mt-1 font-medium">{currentSubscription.cancel_reason === 'replaced_by_new_subscription' ? t('history.replaced') : currentSubscription.cancel_reason}</p></div>}
      </article>

      {canPerformRenewal && (
        <article className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div>
            <h2 className="text-lg font-semibold">{t('detail.renewTitle')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('detail.renewRule')}</p>
          </div>
          {renewError && <Feedback role="alert" tone="error">{t(renewError)}</Feedback>}
          <form className="flex flex-wrap items-end gap-3" noValidate onSubmit={renewForm.handleSubmit(submitRenewal)}>
            <label className="min-w-60 flex-1 space-y-2">
              <span className="block text-sm font-medium">{t('detail.renewPlan')}</span>
              <select
                className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                {...renewForm.register('plan_id')}
                value={renewalPlanId}
              >
                {plansQuery.data?.map((plan) => (
                  <option key={plan.id} value={plan.id}>{plan.name} · {formatPrice(plan.price)} / {t('plans.durationDays', { count: plan.duration_days })}</option>
                ))}
              </select>
            </label>
            <Button disabled={renewalMutation.isPending || !renewalPlanId} type="submit">
              {renewalMutation.isPending ? t('detail.renewing') : t('detail.renew')}
            </Button>
          </form>
        </article>
      )}
      {canRenew && subscription.status !== 'cancelled' && plansQuery.isSuccess && plansQuery.data.length === 0 && (
        <Feedback>{t('detail.noPlans')}</Feedback>
      )}

      {canPerformCancellation && (
        <article className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div>
            <h2 className="text-lg font-semibold">{t('detail.cancelTitle')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('detail.cancelDescription')}</p>
          </div>
          <form className="space-y-4" noValidate onSubmit={cancelForm.handleSubmit(submitCancellation)}>
            <label className="block space-y-2">
              <span className="text-sm font-medium">{t('detail.cancelReason')}</span>
              <textarea
                className="min-h-24 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                maxLength={500}
                {...cancelForm.register('cancel_reason')}
              />
            </label>
            <Button disabled={cancelMutation.isPending} type="submit" variant="outline">
              {cancelMutation.isPending ? t('detail.cancelling') : t('detail.cancel')}
            </Button>
          </form>
        </article>
      )}
    </section>
  )
}
