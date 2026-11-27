import { zodResolver } from '@hookform/resolvers/zod'
import { X } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { AuthField } from '@/features/auth/components/AuthField'
import { getAuthErrorKey } from '@/features/auth/services/auth-errors'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { createMemberAccount, MemberCreateSignOutError } from '../services/member-service'
import { memberCreateSchema, type MemberCreateFormValues } from '../schemas/member-schemas'

type Notice = { key: string; namespace: 'members' | 'auth'; tone: 'error' | 'success' }

const initialValues: MemberCreateFormValues = {
  full_name: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
}

interface CreateMemberPageProps {
  embedded?: boolean
  onClose?: () => void
}

export function CreateMemberPage({ embedded = false, onClose }: CreateMemberPageProps = {}) {
  const { t } = useTranslation(['members', 'auth'])
  const { isConfigured } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<Notice | null>(null)
  const form = useForm<MemberCreateFormValues>({
    resolver: zodResolver(memberCreateSchema),
    defaultValues: initialValues,
  })
  const createMutation = useMutation({ mutationFn: createMemberAccount })

  function validationError(messageKey?: string) {
    return messageKey
      ? t(`validation.${messageKey}`, { ns: 'members', defaultValue: t('validation.invalid', { ns: 'members' }) })
      : undefined
  }

  async function submit(values: MemberCreateFormValues) {
    setNotice(null)
    try {
      const result = await createMutation.mutateAsync(values)
      await queryClient.invalidateQueries({ queryKey: ['members', 'list'] })
      if (result.administratorMustSignInAgain) {
        navigate('/login', { replace: true })
        return
      }
      form.reset(initialValues)
      setNotice({ key: 'create.createdConfirmation', namespace: 'members', tone: 'success' })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Member creation failed:', error)
      if (error instanceof MemberCreateSignOutError) {
        setNotice({ key: 'create.sessionReplacedSignOutFailed', namespace: 'members', tone: 'error' })
      } else {
        setNotice({ key: getAuthErrorKey(error), namespace: 'auth', tone: 'error' })
      }
    }
  }

  return (
    <section className={`${embedded ? '' : 'mx-auto max-w-3xl'} space-y-6 px-5 py-8 sm:px-8 sm:py-10`}>
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t('create.title', { ns: 'members' })}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('create.description', { ns: 'members' })}</p>
        </div>
        {embedded && (
          <Button aria-label={t('create.close', { ns: 'members' })} onClick={onClose} size="icon" type="button" variant="ghost">
            <X aria-hidden="true" className="size-4" />
          </Button>
        )}
      </header>

      <div className="space-y-3">
        {!isConfigured && <Feedback role="alert" tone="error">{t('errors.configuration', { ns: 'auth' })}</Feedback>}
        <Feedback>{t('create.confirmationWarning', { ns: 'members' })}</Feedback>
        <Feedback>{t('create.statusWarning', { ns: 'members' })}</Feedback>
        <Feedback>{t('create.noHardDelete', { ns: 'members' })}</Feedback>
      </div>

      {notice && (
        <Feedback role={notice.tone === 'error' ? 'alert' : 'status'} tone={notice.tone}>
          {t(notice.key, { ns: notice.namespace })}
        </Feedback>
      )}

      <form className="grid gap-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 sm:p-7" noValidate onSubmit={form.handleSubmit(submit)}>
        <AuthField
          autoComplete="name"
          error={validationError(form.formState.errors.full_name?.message)}
          id="create-member-name"
          label={t('create.fullName', { ns: 'members' })}
          registration={form.register('full_name')}
          type="text"
        />
        <AuthField
          autoComplete="tel"
          error={validationError(form.formState.errors.phone?.message)}
          id="create-member-phone"
          label={t('create.phone', { ns: 'members' })}
          registration={form.register('phone')}
          type="tel"
        />
        <AuthField
          autoComplete="email"
          error={validationError(form.formState.errors.email?.message)}
          id="create-member-email"
          label={t('create.email', { ns: 'members' })}
          registration={form.register('email')}
          type="email"
        />
        <div className="hidden sm:block" />
        <AuthField
          autoComplete="new-password"
          error={validationError(form.formState.errors.password?.message)}
          id="create-member-password"
          label={t('create.password', { ns: 'members' })}
          registration={form.register('password')}
          type="password"
        />
        <AuthField
          autoComplete="new-password"
          error={validationError(form.formState.errors.confirmPassword?.message)}
          id="create-member-confirm-password"
          label={t('create.confirmPassword', { ns: 'members' })}
          registration={form.register('confirmPassword')}
          type="password"
        />
        <Button className="sm:col-span-2" disabled={createMutation.isPending || !isConfigured} type="submit">
          {createMutation.isPending ? t('create.creating', { ns: 'members' }) : t('create.submit', { ns: 'members' })}
        </Button>
      </form>
    </section>
  )
}
