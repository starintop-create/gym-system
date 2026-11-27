import { zodResolver } from '@hookform/resolvers/zod'
import { format, isValid, parseISO } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { hasPermission } from '@/lib/permissions'
import { getSubscriptionErrorKey, isSubscriptionOverlapError, fetchSubscriptionPlans, searchSubscriptionMembers, createSubscription } from '../services/subscription-service'
import { computeSubscriptionEndDate, todayAsDateString } from '../services/subscription-dates'
import { subscriptionCreateSchema, type SubscriptionCreateFormValues } from '../schemas/subscription-schemas'

export function NewSubscriptionPage() {
  const { i18n, t } = useTranslation('subscriptions')
  const { permissions } = useAuth()
  const canViewSubscriptions = hasPermission(permissions, 'subscriptions.view')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [memberSearch, setMemberSearch] = useState('')
  const [selectedMember, setSelectedMember] = useState<{ member_id: string; full_name: string; phone: string; email: string | null } | null>(null)
  const [notice, setNotice] = useState<{ key: string; tone: 'error' | 'success' } | null>(null)
  const form = useForm<SubscriptionCreateFormValues>({
    resolver: zodResolver(subscriptionCreateSchema),
    defaultValues: { member_id: '', plan_id: '', start_date: todayAsDateString() },
  })
  const memberId = useWatch({ control: form.control, name: 'member_id' })
  const selectedPlanId = useWatch({ control: form.control, name: 'plan_id' })
  const startDate = useWatch({ control: form.control, name: 'start_date' })
  const plansQuery = useQuery({
    queryKey: ['subscriptions', 'plans', false],
    queryFn: () => fetchSubscriptionPlans(),
  })
  const membersQuery = useQuery({
    queryKey: ['subscriptions', 'member-search', memberSearch.trim()],
    queryFn: () => searchSubscriptionMembers(memberSearch),
    enabled: memberSearch.trim().length >= 2 && !selectedMember,
  })
  const createMutation = useMutation({
    mutationFn: (input: { memberId: string; planId: string; startDate: string; replaceExisting: boolean }) => createSubscription(input),
  })
  const selectedPlan = plansQuery.data?.find((plan) => plan.id === selectedPlanId)
  const canPreviewEndDate = Boolean(startDate && startDate.length === 10 && isValid(parseISO(startDate)) && selectedPlan)
  const dateLocale = i18n.language.startsWith('ar') ? ar : enUS
  const numberLocale = i18n.language.startsWith('ar') ? 'ar-EG' : 'en-EG'
  const displayPrice = (price: number) => new Intl.NumberFormat(numberLocale, {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 2,
  }).format(price)

  async function create(replaceExisting: boolean) {
    const values = form.getValues()
    return createMutation.mutateAsync({
      memberId: values.member_id,
      planId: values.plan_id,
      startDate: values.start_date,
      replaceExisting,
    })
  }

  async function submit() {
    setNotice(null)
    try {
      let subscriptionId: string
      try {
        subscriptionId = await create(false)
      } catch (error) {
        if (!isSubscriptionOverlapError(error)) throw error
        const confirmed = window.confirm(t('create.confirmReplaceExisting'))
        if (!confirmed) {
          setNotice({ key: 'errors.activeOverlap', tone: 'error' })
          return
        }
        subscriptionId = await create(true)
      }
      await queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
      if (canViewSubscriptions) {
        navigate(`/admin/subscriptions/${subscriptionId}`)
      } else {
        form.reset({ member_id: '', plan_id: '', start_date: todayAsDateString() })
        setSelectedMember(null)
        setMemberSearch('')
        setNotice({ key: 'create.created', tone: 'success' })
      }
    } catch (error) {
      if (import.meta.env.DEV) console.error('Subscription creation failed:', error)
      setNotice({ key: getSubscriptionErrorKey(error), tone: 'error' })
    }
  }

  function selectMember(member: NonNullable<typeof selectedMember>) {
    setSelectedMember(member)
    setMemberSearch(member.full_name)
    form.setValue('member_id', member.member_id, { shouldValidate: true })
  }

  if (plansQuery.isPending) return <LoadingState label={t('loading')} />

  function validationError(messageKey?: string) {
    return messageKey
      ? t(`validation.${messageKey}`, { defaultValue: t('validation.invalid') })
      : undefined
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6 px-5 py-8 sm:px-8 sm:py-10">
      <header>
        <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" to="/admin/subscriptions">{t('create.back')}</Link>
        <h1 className="mt-3 text-2xl font-semibold">{t('create.title')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('create.description')}</p>
      </header>

      {plansQuery.isError && <Feedback role="alert" tone="error">{t(getSubscriptionErrorKey(plansQuery.error))}</Feedback>}
      {notice && <Feedback role={notice.tone === 'error' ? 'alert' : 'status'} tone={notice.tone}>{t(notice.key)}</Feedback>}
      {plansQuery.isSuccess && plansQuery.data.length === 0 && <Feedback>{t('create.noPlans')}</Feedback>}
      {plansQuery.isSuccess && plansQuery.data.length > 0 && (
        <form className="grid gap-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 sm:p-7" noValidate onSubmit={form.handleSubmit(submit)}>
          <div className="space-y-2 sm:col-span-2">
            <label className="block text-sm font-medium" htmlFor="subscription-member-search">{t('create.member')}</label>
            <input
              aria-invalid={Boolean(form.formState.errors.member_id)}
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              id="subscription-member-search"
              onChange={(event) => {
                setSelectedMember(null)
                setMemberSearch(event.target.value)
                form.setValue('member_id', '', { shouldValidate: true })
              }}
              type="search"
              value={memberSearch}
            />
            {form.formState.errors.member_id?.message && (
              <p className="text-sm text-red-700 dark:text-red-300">{validationError(form.formState.errors.member_id.message)}</p>
            )}
            {selectedMember && (
              <p className="text-sm text-muted-foreground">
                {selectedMember.phone}{selectedMember.email ? ` · ${selectedMember.email}` : ''}
              </p>
            )}
            {memberSearch.trim().length >= 2 && !selectedMember && membersQuery.isPending && <p className="text-sm text-muted-foreground">{t('create.searchingMembers')}</p>}
            {membersQuery.isError && <p className="text-sm text-red-700 dark:text-red-300">{t(getSubscriptionErrorKey(membersQuery.error))}</p>}
            {membersQuery.isSuccess && !selectedMember && (
              membersQuery.data.length ? (
                <ul className="max-h-56 overflow-y-auto rounded-lg border border-border">
                  {membersQuery.data.map((member) => (
                    <li key={member.member_id}>
                      <button
                        className="w-full border-b border-border px-3 py-2 text-start last:border-b-0 hover:bg-muted"
                        onClick={() => selectMember(member)}
                        type="button"
                      >
                        <span className="block font-medium">{member.full_name}</span>
                        <span className="block text-xs text-muted-foreground">{member.phone}{member.email ? ` · ${member.email}` : ''}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted-foreground">{t('create.noMembersFound')}</p>
            )}
            {!memberId && memberSearch.trim().length < 2 && <p className="text-xs text-muted-foreground">{t('create.memberSearchHint')}</p>}
          </div>

          <label className="space-y-2">
            <span className="block text-sm font-medium">{t('create.plan')}</span>
            <select
              aria-invalid={Boolean(form.formState.errors.plan_id)}
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
              {...form.register('plan_id')}
            >
              <option value="">{t('create.selectPlan')}</option>
              {plansQuery.data.map((plan) => (
                <option key={plan.id} value={plan.id}>{plan.name} · {displayPrice(plan.price)} / {t('plans.durationDays', { count: plan.duration_days })}</option>
              ))}
            </select>
            {form.formState.errors.plan_id?.message && <span className="block text-sm text-red-700 dark:text-red-300">{validationError(form.formState.errors.plan_id.message)}</span>}
          </label>
          <label className="space-y-2">
            <span className="block text-sm font-medium">{t('create.startDate')}</span>
            <input
              aria-invalid={Boolean(form.formState.errors.start_date)}
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
              type="date"
              {...form.register('start_date')}
            />
            {form.formState.errors.start_date?.message && <span className="block text-sm text-red-700 dark:text-red-300">{validationError(form.formState.errors.start_date.message)}</span>}
          </label>
          {canPreviewEndDate && selectedPlan && (
            <p className="text-sm text-muted-foreground sm:col-span-2">
              {t('create.computedEndDate', {
                date: format(parseISO(computeSubscriptionEndDate(startDate, selectedPlan.duration_days)), 'PP', { locale: dateLocale }),
              })}
            </p>
          )}
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <Button disabled={createMutation.isPending} type="submit">
              {createMutation.isPending ? t('create.saving') : t('create.submit')}
            </Button>
            <Button asChild variant="outline"><Link to="/admin/subscriptions">{t('create.cancel')}</Link></Button>
          </div>
        </form>
      )}
    </section>
  )
}
