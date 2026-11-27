import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import { X } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { AuthField } from '@/features/auth/components/AuthField'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { hasPermission } from '@/lib/permissions'
import { MemberStatusBadge } from '../components/MemberStatusBadge'
import { memberUpdateSchema, type MemberUpdateFormValues } from '../schemas/member-schemas'
import {
  fetchMemberDetail,
  getMemberErrorKey,
  setMemberStatus,
  updateMember,
} from '../services/member-service'
import { accountStatuses, type AccountStatus } from '../types'

type Notice = { key: string; tone: 'error' | 'success' }

interface MemberDetailPageProps {
  memberId?: string
  embedded?: boolean
  onClose?: () => void
}

export function MemberDetailPage({ memberId, embedded = false, onClose }: MemberDetailPageProps = {}) {
  const { id: routeMemberId } = useParams()
  const id = memberId ?? routeMemberId
  const { i18n, t } = useTranslation('members')
  const { permissions } = useAuth()
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<Notice | null>(null)
  const memberQuery = useQuery({
    queryKey: ['members', 'detail', id],
    queryFn: () => id ? fetchMemberDetail(id) : Promise.resolve(null),
    enabled: Boolean(id),
  })
  const member = memberQuery.data
  const canUpdate = hasPermission(permissions, 'members.update')
  const form = useForm<MemberUpdateFormValues>({
    resolver: zodResolver(memberUpdateSchema),
    defaultValues: { full_name: '', phone: '' },
  })
  const updateMutation = useMutation({
    mutationFn: (values: MemberUpdateFormValues) => {
      if (!id) throw new Error('Member id is required.')
      return updateMember(id, values)
    },
  })
  const statusMutation = useMutation({
    mutationFn: (status: AccountStatus) => {
      if (!id) throw new Error('Member id is required.')
      return setMemberStatus(id, status)
    },
  })

  useEffect(() => {
    if (member) form.reset({ full_name: member.full_name, phone: member.phone })
  }, [form, member])

  if (memberQuery.isPending) return <LoadingState label={t('loading')} />

  if (memberQuery.isError) {
    return (
      <section className={`${embedded ? '' : 'mx-auto max-w-4xl'} px-5 py-10 sm:px-8`}>
        <Feedback role="alert" tone="error">{t(getMemberErrorKey(memberQuery.error))}</Feedback>
      </section>
    )
  }

  if (!member) {
    return (
      <section className={`${embedded ? '' : 'mx-auto max-w-4xl'} space-y-5 px-5 py-10 sm:px-8`}>
        <Feedback>{t('notFound')}</Feedback>
        <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" to="/admin/members">
          {t('title')}
        </Link>
      </section>
    )
  }

  const locale = i18n.language.startsWith('ar') ? ar : enUS
  const memberName = member.full_name
  const displayDate = (value: string) => {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? t('notAvailable') : format(date, 'PPpp', { locale })
  }

  function validationError(messageKey?: string) {
    return messageKey
      ? t(`validation.${messageKey}`, { defaultValue: t('validation.invalid') })
      : undefined
  }

  async function submitDetails(values: MemberUpdateFormValues) {
    setNotice(null)
    try {
      await updateMutation.mutateAsync(values)
      await queryClient.invalidateQueries({ queryKey: ['members'] })
      setNotice({ key: 'details.saved', tone: 'success' })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Member update failed:', error)
      setNotice({ key: getMemberErrorKey(error), tone: 'error' })
    }
  }

  async function changeStatus(status: AccountStatus) {
    const translatedStatus = t(`status.${status}`)
    if (!window.confirm(t('statusManagement.confirm', { name: memberName, status: translatedStatus }))) return

    setNotice(null)
    try {
      await statusMutation.mutateAsync(status)
      await queryClient.invalidateQueries({ queryKey: ['members'] })
      setNotice({ key: 'statusManagement.saved', tone: 'success' })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Member status update failed:', error)
      setNotice({ key: getMemberErrorKey(error), tone: 'error' })
    }
  }

  return (
    <section className={`${embedded ? '' : 'mx-auto max-w-4xl'} space-y-6 px-5 py-8 sm:px-8 sm:py-10`}>
      <header>
        {embedded ? (
          <Button className="mb-2" onClick={onClose} type="button" variant="ghost">
            <X aria-hidden="true" className="size-4" />
            {t('closeDetails')}
          </Button>
        ) : (
          <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" to="/admin/members">
            {t('title')}
          </Link>
        )}
        <h1 className="mt-3 text-2xl font-semibold">{member.full_name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('details.description')}</p>
      </header>

      {notice && <Feedback role={notice.tone === 'error' ? 'alert' : 'status'} tone={notice.tone}>{t(notice.key)}</Feedback>}

      <article className="grid gap-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 sm:p-7">
        <div>
          <p className="text-sm text-muted-foreground">{t('details.fullName')}</p>
          <p className="mt-1 font-medium">{member.full_name}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{t('details.phone')}</p>
          <p className="mt-1 font-medium">{member.phone || t('noPhone')}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{t('details.email')}</p>
          <p className="mt-1 break-all font-medium">{member.email ?? t('notAvailable')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('details.emailReadOnly')}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{t('details.roles')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {member.roles.map((role) => (
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium" key={role}>
                {t(`roles.${role}`)}
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{t('details.status')}</p>
          <div className="mt-2"><MemberStatusBadge status={member.account_status} /></div>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{t('details.created')}</p>
          <p className="mt-1 font-medium">{displayDate(member.created_at)}</p>
        </div>
        <div className="sm:col-span-2">
          <p className="text-sm text-muted-foreground">{t('details.updated')}</p>
          <p className="mt-1 font-medium">{displayDate(member.updated_at)}</p>
        </div>
      </article>

      {canUpdate && (
        <article className="rounded-2xl border border-border bg-card p-5 sm:p-7">
          <h2 className="text-lg font-semibold">{t('details.editTitle')}</h2>
          <form className="mt-5 grid gap-5 sm:grid-cols-2" noValidate onSubmit={form.handleSubmit(submitDetails)}>
            <AuthField
              autoComplete="name"
              error={validationError(form.formState.errors.full_name?.message)}
              id="member-full-name"
              label={t('details.fullName')}
              registration={form.register('full_name')}
              type="text"
            />
            <AuthField
              autoComplete="tel"
              error={validationError(form.formState.errors.phone?.message)}
              id="member-phone"
              label={t('details.phone')}
              registration={form.register('phone')}
              type="tel"
            />
            <Button className="sm:col-span-2" disabled={updateMutation.isPending} type="submit">
              {updateMutation.isPending ? t('details.saving') : t('details.save')}
            </Button>
          </form>
        </article>
      )}

      {canUpdate && (
        <article className="rounded-2xl border border-border bg-card p-5 sm:p-7">
          <h2 className="text-lg font-semibold">{t('statusManagement.title')}</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('statusManagement.description')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {accountStatuses.map((status) => (
              <Button
                disabled={status === member.account_status || statusMutation.isPending}
                key={status}
                onClick={() => void changeStatus(status)}
                type="button"
                variant={status === member.account_status ? 'default' : 'outline'}
              >
                {t(`status.${status}`)}
              </Button>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">{t('create.noHardDelete')}</p>
        </article>
      )}
    </section>
  )
}
