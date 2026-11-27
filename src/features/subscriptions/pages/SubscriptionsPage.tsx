import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { hasPermission } from '@/lib/permissions'
import { SubscriptionFilters, type SubscriptionFilterFormValues } from '../components/SubscriptionFilters'
import { SubscriptionList } from '../components/SubscriptionList'
import {
  fetchSubscriptionPlans,
  fetchSubscriptions,
  getSubscriptionErrorKey,
  refreshSubscriptionStatuses,
} from '../services/subscription-service'
import { normalizeSubscriptionFilters } from '../services/subscription-filters'
import { SUBSCRIPTIONS_PAGE_SIZE } from '../types'

const initialFormFilters: SubscriptionFilterFormValues = { search: '', planId: '', status: '' }

export function SubscriptionsPage() {
  const { t } = useTranslation('subscriptions')
  const { permissions } = useAuth()
  const canCreate = hasPermission(permissions, 'subscriptions.create')
  const queryClient = useQueryClient()
  const [formFilters, setFormFilters] = useState(initialFormFilters)
  const [filters, setFilters] = useState(() => normalizeSubscriptionFilters({ limit: SUBSCRIPTIONS_PAGE_SIZE }))
  const [notice, setNotice] = useState<{ message: string; tone: 'error' | 'success' } | null>(null)
  const subscriptionsQuery = useQuery({
    queryKey: ['subscriptions', 'list', filters],
    queryFn: () => fetchSubscriptions(filters),
  })
  const plansQuery = useQuery({
    queryKey: ['subscriptions', 'plans', true],
    queryFn: () => fetchSubscriptionPlans(true),
  })
  const refreshMutation = useMutation({ mutationFn: refreshSubscriptionStatuses })

  if (subscriptionsQuery.isPending || plansQuery.isPending) return <LoadingState label={t('loading')} />

  const totalCount = subscriptionsQuery.data?.totalCount ?? 0
  const pageCount = Math.max(1, Math.ceil(totalCount / filters.limit))
  const currentPage = Math.floor(filters.offset / filters.limit) + 1
  const hasActiveFilters = Boolean(filters.search || filters.planId || filters.status)

  function applyFilters() {
    setFilters(normalizeSubscriptionFilters({
      ...formFilters,
      limit: SUBSCRIPTIONS_PAGE_SIZE,
      offset: 0,
    }))
  }

  function clearFilters() {
    setFormFilters(initialFormFilters)
    setFilters(normalizeSubscriptionFilters({ limit: SUBSCRIPTIONS_PAGE_SIZE, offset: 0 }))
  }

  async function refreshStatuses() {
    setNotice(null)
    try {
      const count = await refreshMutation.mutateAsync()
      await queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
      setNotice({ message: t('list.statusesRefreshed', { count }), tone: 'success' })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Subscription status refresh failed:', error)
      setNotice({ message: t(getSubscriptionErrorKey(error)), tone: 'error' })
    }
  }

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t('list.title')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('list.description')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={refreshMutation.isPending} onClick={() => void refreshStatuses()} type="button" variant="outline">
            {refreshMutation.isPending ? t('list.refreshing') : t('list.refreshStatuses')}
          </Button>
          {canCreate && <Button asChild><Link to="/admin/subscriptions/new">{t('list.add')}</Link></Button>}
        </div>
      </header>

      {notice && <Feedback role={notice.tone === 'error' ? 'alert' : 'status'} tone={notice.tone}>{notice.message}</Feedback>}
      {plansQuery.isError && <Feedback role="alert" tone="error">{t(getSubscriptionErrorKey(plansQuery.error))}</Feedback>}
      <SubscriptionFilters
        onApply={applyFilters}
        onChange={setFormFilters}
        onClear={clearFilters}
        plans={plansQuery.data ?? []}
        values={formFilters}
      />
      {subscriptionsQuery.isError && <Feedback role="alert" tone="error">{t(getSubscriptionErrorKey(subscriptionsQuery.error))}</Feedback>}
      {subscriptionsQuery.isSuccess && (
        <p className="text-sm text-muted-foreground">
          {t('list.total', { count: totalCount })}
        </p>
      )}
      {subscriptionsQuery.isSuccess && subscriptionsQuery.data.subscriptions.length === 0 ? (
        <Feedback>{hasActiveFilters ? t('list.noResults') : t('list.empty')}</Feedback>
      ) : subscriptionsQuery.isSuccess && (
        <>
          <SubscriptionList subscriptions={subscriptionsQuery.data.subscriptions} />
          <div className="flex items-center justify-end gap-3 text-sm">
            <Button
              disabled={filters.offset === 0}
              onClick={() => setFilters((current) => normalizeSubscriptionFilters({
                ...current,
                offset: current.offset - current.limit,
              }))}
              type="button"
              variant="outline"
            >
              {t('list.previous')}
            </Button>
            <span aria-live="polite" className="text-muted-foreground">{t('list.page', { page: currentPage, pages: pageCount })}</span>
            <Button
              disabled={filters.offset + filters.limit >= totalCount}
              onClick={() => setFilters((current) => normalizeSubscriptionFilters({
                ...current,
                offset: current.offset + current.limit,
              }))}
              type="button"
              variant="outline"
            >
              {t('list.next')}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
