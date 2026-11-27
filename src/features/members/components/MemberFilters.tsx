import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { accountStatuses, memberRoles } from '../types'

export type MemberFilterFormValues = {
  search: string
  status: string
  role: string
}

interface MemberFiltersProps {
  values: MemberFilterFormValues
  onChange: (values: MemberFilterFormValues) => void
  onApply: () => void
  onClear: () => void
}

export function MemberFilters({ values, onChange, onApply, onClear }: MemberFiltersProps) {
  const { t } = useTranslation('members')

  return (
    <form
      className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,2fr)_1fr_1fr_auto_auto]"
      onSubmit={(event) => {
        event.preventDefault()
        onApply()
      }}
    >
      <label className="space-y-1.5 text-sm font-medium">
        <span>{t('search')}</span>
        <input
          className="h-10 w-full rounded-lg border border-border bg-background px-3 font-normal text-foreground"
          onChange={(event) => onChange({ ...values, search: event.target.value })}
          type="search"
          value={values.search}
        />
      </label>
      <label className="space-y-1.5 text-sm font-medium">
        <span>{t('statusFilter')}</span>
        <select
          className="h-10 w-full rounded-lg border border-border bg-background px-3 font-normal text-foreground"
          onChange={(event) => onChange({ ...values, status: event.target.value })}
          value={values.status}
        >
          <option value="">{t('allStatuses')}</option>
          {accountStatuses.map((status) => (
            <option key={status} value={status}>{t(`status.${status}`)}</option>
          ))}
        </select>
      </label>
      <label className="space-y-1.5 text-sm font-medium">
        <span>{t('roleFilter')}</span>
        <select
          className="h-10 w-full rounded-lg border border-border bg-background px-3 font-normal text-foreground"
          onChange={(event) => onChange({ ...values, role: event.target.value })}
          value={values.role}
        >
          <option value="">{t('allRoles')}</option>
          {memberRoles.map((role) => (
            <option key={role} value={role}>{t(`roles.${role}`)}</option>
          ))}
        </select>
      </label>
      <Button className="self-end" type="submit">{t('applyFilters')}</Button>
      <Button className="self-end" onClick={onClear} type="button" variant="outline">{t('clearFilters')}</Button>
    </form>
  )
}
