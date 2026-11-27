import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { AuthField } from '../components/AuthField'
import { getAuthErrorKey } from '../services/auth-errors'
import { requestPasswordReset } from '../services/auth-service'
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '../schemas/auth-schemas'
import { useAuth } from '../hooks/useAuth'

export function ForgotPasswordPage() {
  const { isConfigured } = useAuth()
  const { t } = useTranslation('auth')
  const [message, setMessage] = useState<{ text: string; tone: 'error' | 'success' } | null>(null)
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(values: ForgotPasswordFormValues) {
    setMessage(null)
    try {
      await requestPasswordReset(values)
      setMessage({ text: t('forgotPassword.genericSuccess'), tone: 'success' })
    } catch (error) {
      setMessage({ text: t(getAuthErrorKey(error)), tone: 'error' })
      if (import.meta.env.DEV) console.error('Password recovery request failed:', error)
    }
  }

  const emailError = form.formState.errors.email?.message

  return (
    <div>
      <h1 className="text-2xl font-semibold">{t('forgotPassword.title')}</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('forgotPassword.description')}</p>
      {!isConfigured && <Feedback className="mt-5" tone="error">{t('errors.configuration')}</Feedback>}
      {message && <div className="mt-5"><Feedback tone={message.tone}>{message.text}</Feedback></div>}
      <form className="mt-6 space-y-5" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <AuthField
          autoComplete="email"
          error={emailError ? t(`validation.${emailError}`, { defaultValue: t('validation.invalid') }) : undefined}
          id="recovery-email"
          label={t('fields.email')}
          registration={form.register('email')}
          type="email"
        />
        <Button className="w-full" disabled={form.formState.isSubmitting || !isConfigured} type="submit">
          {form.formState.isSubmitting ? t('submitting') : t('forgotPassword.submit')}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link className="font-medium text-primary underline-offset-4 hover:underline" to="/login">
          {t('login.title')}
        </Link>
      </p>
    </div>
  )
}
