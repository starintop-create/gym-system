import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { AuthField } from '../components/AuthField'
import { useAuth } from '../hooks/useAuth'
import { getAuthErrorKey } from '../services/auth-errors'
import { updatePassword } from '../services/auth-service'
import { resetPasswordSchema, type ResetPasswordFormValues } from '../schemas/auth-schemas'

export function ResetPasswordPage() {
  const { isConfigured, isLoading, isRecoverySession } = useAuth()
  const { t } = useTranslation('auth')
  const navigate = useNavigate()
  const [message, setMessage] = useState<string | null>(null)
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  if (isLoading) return <LoadingState label={t('loading')} />
  if (!isConfigured) {
    return <Feedback role="alert" tone="error">{t('errors.configuration')}</Feedback>
  }
  if (!isRecoverySession) {
    return (
      <div>
        <Feedback role="alert" tone="error">{t('errors.expiredRecovery')}</Feedback>
        <p className="mt-5 text-center text-sm">
          <Link className="font-medium text-primary underline-offset-4 hover:underline" to="/forgot-password">
            {t('forgotPassword.title')}
          </Link>
        </p>
      </div>
    )
  }

  async function onSubmit(values: ResetPasswordFormValues) {
    setMessage(null)
    try {
      await updatePassword(values)
      navigate('/member', { replace: true })
    } catch (error) {
      setMessage(t(getAuthErrorKey(error)))
      if (import.meta.env.DEV) console.error('Password update failed:', error)
    }
  }

  function validationError(messageKey?: string) {
    return messageKey ? t(`validation.${messageKey}`, { defaultValue: t('validation.invalid') }) : undefined
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">{t('resetPassword.title')}</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('resetPassword.description')}</p>
      {!isConfigured && <Feedback className="mt-5" tone="error">{t('errors.configuration')}</Feedback>}
      {message && <div className="mt-5"><Feedback tone="error">{message}</Feedback></div>}
      <form className="mt-6 space-y-5" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <AuthField
          autoComplete="new-password"
          error={validationError(form.formState.errors.password?.message)}
          id="reset-password"
          label={t('fields.password')}
          registration={form.register('password')}
          type="password"
        />
        <AuthField
          autoComplete="new-password"
          error={validationError(form.formState.errors.confirmPassword?.message)}
          id="reset-confirm-password"
          label={t('fields.confirmPassword')}
          registration={form.register('confirmPassword')}
          type="password"
        />
        <Button className="w-full" disabled={form.formState.isSubmitting || !isConfigured} type="submit">
          {form.formState.isSubmitting ? t('submitting') : t('resetPassword.submit')}
        </Button>
      </form>
    </div>
  )
}
