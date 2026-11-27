import { format } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { MemberListItem } from '../types'
import { MemberStatusBadge } from './MemberStatusBadge'

function MemberRoles({ roles }: { roles: MemberListItem['roles'] }) {
  const { t } = useTranslation('members')

  return (
    <div className="flex flex-wrap gap-1">
      {roles.map((role) => (
        <span className="rounded-full bg-muted px-2 py-1 text-xs" key={role}>{t(`roles.${role}`)}</span>
      ))}
    </div>
  )
}

function MemberJoinDate({ date }: { date: string }) {
  const { i18n, t } = useTranslation('members')
  const locale = i18n.language.startsWith('ar') ? ar : enUS
  const parsedDate = new Date(date)
  return (
    <time dateTime={date}>
      {Number.isNaN(parsedDate.getTime()) ? t('notAvailable') : format(parsedDate, 'PP', { locale })}
    </time>
  )
}

interface MemberListProps {
  members: MemberListItem[]
  onSelectMember?: (userId: string) => void
}

function MemberName({
  member,
  onSelectMember,
}: {
  member: MemberListItem
  onSelectMember?: (userId: string) => void
}) {
  if (onSelectMember) {
    return (
      <Button
        className="h-auto p-0 text-start font-medium text-primary underline-offset-4 hover:underline"
        onClick={() => onSelectMember(member.user_id)}
        type="button"
        variant="ghost"
      >
        {member.full_name}
      </Button>
    )
  }

  return (
    <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/admin/members/${member.user_id}`}>
      {member.full_name}
    </Link>
  )
}

export function MemberList({ members, onSelectMember }: MemberListProps) {
  const { t } = useTranslation('members')

  return (
    <>
      <div className="hidden overflow-x-auto rounded-xl border border-border md:block">
        <table className="w-full min-w-[840px] border-collapse text-start text-sm">
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">{t('table.name')}</th>
              <th className="px-4 py-3 font-medium">{t('table.phone')}</th>
              <th className="px-4 py-3 font-medium">{t('table.email')}</th>
              <th className="px-4 py-3 font-medium">{t('table.roles')}</th>
              <th className="px-4 py-3 font-medium">{t('table.status')}</th>
              <th className="px-4 py-3 font-medium">{t('table.joined')}</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr className="border-t border-border" key={member.user_id}>
                <td className="px-4 py-3">
                  <MemberName member={member} onSelectMember={onSelectMember} />
                </td>
                <td className="px-4 py-3">{member.phone || t('noPhone')}</td>
                <td className="px-4 py-3">{member.email ?? t('notAvailable')}</td>
                <td className="px-4 py-3"><MemberRoles roles={member.roles} /></td>
                <td className="px-4 py-3"><MemberStatusBadge status={member.account_status} /></td>
                <td className="px-4 py-3"><MemberJoinDate date={member.created_at} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-3 md:hidden">
        {members.map((member) => (
          <li className="rounded-xl border border-border bg-card p-4" key={member.user_id}>
            <div className="flex items-start justify-between gap-3">
              <MemberName member={member} onSelectMember={onSelectMember} />
              <MemberStatusBadge status={member.account_status} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{member.phone || t('noPhone')}</p>
            <p className="mt-1 break-all text-sm text-muted-foreground">{member.email ?? t('notAvailable')}</p>
            <div className="mt-3"><MemberRoles roles={member.roles} /></div>
            <p className="mt-3 text-xs text-muted-foreground">
              {t('table.joined')}: <MemberJoinDate date={member.created_at} />
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}
