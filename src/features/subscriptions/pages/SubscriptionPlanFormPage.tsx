import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { AuthField } from '@/features/auth/components/AuthField'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { hasPermission } from '@/lib/permissions'
import { fetchSubscriptionPlans, createSubscriptionPlan, getSubscriptionErrorKey, updateSubscriptionPlan } from '../services/subscription-service'
import { subscriptionPlanSchema, type SubscriptionPlanFormValues } from '../schemas/subscription-schemas'

const initialValues: SubscriptionPlanFormValues = {
  name: '',
  description: '',
  price: 0,
  duration_days: 30,
}

export function SubscriptionPlanFormPage() {
  const { i18n, t } = useTranslation('subscriptions')
  const { permissions } = useAuth()
  const canViewPlans = hasPermission(permissions, 'subscriptions.view')
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const plansQuery = useQuery({
    queryKey: ['subscriptions', 'plans', true],
    queryFn: () => fetchSubscriptionPlans(true),
    enabled: isEditing,
  })
  const plan = useMemo(() => plansQuery.data?.find((item) => item.id === id), [id, plansQuery.data])
  const returnPath = canViewPlans ? '/admin/plans' : '/admin/subscriptions/new'
  const returnLabel = t(canViewPlans ? 'plans.back' : 'create.back')
  const form = useForm<SubscriptionPlanFormValues>({
    resolver: zodResolver(subscriptionPlanSchema),
    defaultValues: initialValues,
  })
  const saveMutation = useMutation({
    mutationFn: async (values: SubscriptionPlanFormValues) => {
      if (id) {
        await updateSubscriptionPlan(id, values)
      } else {
        await createSubscriptionPlan(values)
      }
    },
  })

  useEffect(() => {
    if (plan) {
      form.reset({
        name: plan.name,
        description: plan.description ?? '',
        price: plan.price,
        duration_days: plan.duration_days,
      })
    }
  }, [form, plan])

  if (isEditing && plansQuery.isPending) return <LoadingState label={t('loading')} />
  if (isEditing && plansQuery.isError) {
    return <section className="mx-auto max-w-3xl px-5 py-10 sm:px-8"><Feedback role="alert" tone="error">{t(getSubscriptionErrorKey(plansQuery.error))}</Feedback></section>
  }

  function validationError(messageKey?: string) {
    return messageKey
      ? t(`validation.${messageKey}`, { defaultValue: t('validation.invalid') })
      : undefined
  }

  async function submit(values: SubscriptionPlanFormValues) {
    setErrorKey(null)
    try {
      await saveMutation.mutateAsync(values)
      await queryClient.invalidateQueries({ queryKey: ['subscriptions', 'plans'] })
      navigate(returnPath, { replace: true })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Subscription plan save failed:', error)
      setErrorKey(getSubscriptionErrorKey(error))
    }
  }

  if (isEditing && !plan) {
    return (
      <section className="mx-auto max-w-3xl space-y-5 px-5 py-10 sm:px-8">
        <Feedback>{t('plans.notFound')}</Feedback>
        <Button asChild variant="outline"><Link to={returnPath}>{returnLabel}</Link></Button>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6 px-5 py-8 sm:px-8 sm:py-10">
      <header>
        <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" to={returnPath}>{returnLabel}</Link>
        <h1 className="mt-3 text-2xl font-semibold">{t(isEditing ? 'plans.editTitle' : 'plans.createTitle')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('plans.snapshotNote')}</p>
      </header>

      {errorKey && <Feedback role="alert" tone="error">{t(errorKey)}</Feedback>}
      <form className="grid gap-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 sm:p-7" noValidate onSubmit={form.handleSubmit(submit)}>
        <AuthField
          autoComplete="off"
          error={validationError(form.formState.errors.name?.message)}
          id="subscription-plan-name"
          label={t('plans.name')}
          registration={form.register('name')}
          type="text"
        />
        <AuthField
          autoComplete="off"
          error={validationError(form.formState.errors.price?.message)}
          id="subscription-plan-price"
          label={t('plans.price')}
          min={0.01}
          registration={form.register('price', { valueAsNumber: true })}
          step={0.01}
          type="number"
        />
        <AuthField
          autoComplete="off"
          error={validationError(form.formState.errors.duration_days?.message)}
          id="subscription-plan-duration"
          label={t('plans.duration')}
          min={1}
          registration={form.register('duration_days', { valueAsNumber: true })}
          step={1}
          type="number"
        />
        <label className="space-y-2 sm:col-span-2">
          <span className="block text-sm font-medium">{t('plans.descriptionLabel')}</span>
          <textarea
            aria-invalid={Boolean(form.formState.errors.description)}
            className="min-h-24 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            dir={i18n.dir()}
            {...form.register('description')}
          />
          {form.formState.errors.description?.message && (
            <span className="block text-sm text-red-700 dark:text-red-300">
              {validationError(form.formState.errors.description.message)}
            </span>
          )}
        </label>
        <p className="text-sm text-muted-foreground sm:col-span-2">{t('plans.endDateConvention')}</p>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <Button disabled={saveMutation.isPending} type="submit">
            {saveMutation.isPending ? t('plans.saving') : t(isEditing ? 'plans.saveChanges' : 'plans.create')}
          </Button>
          <Button asChild variant="outline"><Link to={returnPath}>{t('plans.cancel')}</Link></Button>
        </div>
      </form>
    </section>
  )
}
