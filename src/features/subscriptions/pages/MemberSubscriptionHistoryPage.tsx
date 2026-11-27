import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { SubscriptionHistoryList } from '../components/SubscriptionHistoryList'
import { fetchMemberSubscriptionHistory, getSubscriptionErrorKey } from '../services/subscription-service'

export function MemberSubscriptionHistoryPage() {
  const { t } = useTranslation('subscriptions')
  const { memberId } = useParams()
  const historyQuery = useQuery({
    queryKey: ['subscriptions', 'member-history', memberId],
    queryFn: () => memberId ? fetchMemberSubscriptionHistory(memberId) : Promise.resolve([]),
    enabled: Boolean(memberId),
  })

  if (historyQuery.isPending) return <LoadingState label={t('loading')} />

  return (
    <section className="mx-auto max-w-5xl space-y-6 px-5 py-8 sm:px-8 sm:py-10">
      <header>
        <h1 className="text-2xl font-semibold">{t('history.memberTitle')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('history.memberDescription')}</p>
      </header>
      {historyQuery.isError && <Feedback role="alert" tone="error">{t(getSubscriptionErrorKey(historyQuery.error))}</Feedback>}
      {historyQuery.isSuccess && <SubscriptionHistoryList history={historyQuery.data} />}
    </section>
  )
}
