import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { hasPermission } from '@/lib/permissions'
import { getMemberErrorKey, fetchMembers } from '../services/member-service'
import { normalizeMemberFilters } from '../services/member-filters'
import { MEMBERS_PAGE_SIZE } from '../types'
import { MemberFilters, type MemberFilterFormValues } from '../components/MemberFilters'
import { MemberList } from '../components/MemberList'
import { CreateMemberPage } from './CreateMemberPage'
import { MemberDetailPage } from './MemberDetailPage'

const initialFormFilters: MemberFilterFormValues = { search: '', status: '', role: '' }

export function MembersPage() {
  const { t } = useTranslation('members')
  const { permissions } = useAuth()
  const canCreate = hasPermission(permissions, 'members.create')
  const [formFilters, setFormFilters] = useState(initialFormFilters)
  const [filters, setFilters] = useState(() => normalizeMemberFilters({ limit: MEMBERS_PAGE_SIZE }))
  const [isCreatingMember, setIsCreatingMember] = useState(false)
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const query = useQuery({
    queryKey: ['members', 'list', filters],
    queryFn: () => fetchMembers(filters),
  })

  if (query.isPending) return <LoadingState label={t('loading')} />

  const hasActiveFilters = Boolean(filters.search || filters.status || filters.role)
  const totalCount = query.data?.totalCount ?? 0
  const pageCount = Math.max(1, Math.ceil(totalCount / filters.limit))
  const currentPage = Math.floor(filters.offset / filters.limit) + 1
  const firstItem = totalCount === 0 ? 0 : filters.offset + 1
  const lastItem = Math.min(filters.offset + filters.limit, totalCount)

  function applyFilters() {
    setFilters(normalizeMemberFilters({ ...formFilters, limit: MEMBERS_PAGE_SIZE, offset: 0 }))
  }

  function clearFilters() {
    setFormFilters(initialFormFilters)
    setFilters(normalizeMemberFilters({ limit: MEMBERS_PAGE_SIZE, offset: 0 }))
  }

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t('dashboard.title')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('dashboard.description')}</p>
        </div>
        {canCreate && (
          <Button
            aria-expanded={isCreatingMember}
            onClick={() => {
              setIsCreatingMember((open) => !open)
              setSelectedMemberId(null)
            }}
            type="button"
          >
            {isCreatingMember ? t('create.cancel') : t('addMember')}
          </Button>
        )}
      </header>

      {isCreatingMember && canCreate && (
        <article className="rounded-2xl border border-border bg-card">
          <CreateMemberPage embedded onClose={() => setIsCreatingMember(false)} />
        </article>
      )}

      <section aria-labelledby="members-section-title" className="space-y-5">
        <header>
          <h2 className="text-xl font-semibold" id="members-section-title">{t('dashboard.membersSection')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('description')}</p>
        </header>

        <MemberFilters
          onApply={applyFilters}
          onChange={setFormFilters}
          onClear={clearFilters}
          values={formFilters}
        />

        {selectedMemberId && (
          <article className="rounded-2xl border border-border bg-card">
            <MemberDetailPage
              embedded
              key={selectedMemberId}
              memberId={selectedMemberId}
              onClose={() => setSelectedMemberId(null)}
            />
          </article>
        )}

        {query.isError && <Feedback role="alert" tone="error">{t(getMemberErrorKey(query.error))}</Feedback>}

        {query.isSuccess && (
          <p className="text-sm text-muted-foreground">
            {t('showing', { from: firstItem, to: lastItem, count: totalCount })}
          </p>
        )}

        {query.isSuccess && query.data.members.length === 0 ? (
          <Feedback>{hasActiveFilters ? t('noResults') : t('noMembers')}</Feedback>
        ) : query.isSuccess && (
          <>
            <MemberList
              members={query.data.members}
              onSelectMember={(userId) => {
                setIsCreatingMember(false)
                setSelectedMemberId(userId)
              }}
            />
            <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
              <div className="flex items-center gap-2">
                <Button
                  disabled={filters.offset === 0}
                  onClick={() => setFilters((current) => normalizeMemberFilters({
                    ...current,
                    offset: current.offset - current.limit,
                  }))}
                  type="button"
                  variant="outline"
                >
                  {t('previous')}
                </Button>
                <span aria-live="polite" className="text-muted-foreground">
                  {t('page', { page: currentPage, pages: pageCount })}
                </span>
                <Button
                  disabled={filters.offset + filters.limit >= totalCount}
                  onClick={() => setFilters((current) => normalizeMemberFilters({
                    ...current,
                    offset: current.offset + current.limit,
                  }))}
                  type="button"
                  variant="outline"
                >
                  {t('next')}
                </Button>
              </div>
            </div>
          </>
        )}
      </section>
    </section>
  )
}
