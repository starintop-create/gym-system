import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { AuthField } from '../components/AuthField'
import { useAuth } from '../hooks/useAuth'
import { getAuthErrorKey } from '../services/auth-errors'
import { registerAccount } from '../services/auth-service'
import { registrationSchema, type RegistrationFormValues } from '../schemas/auth-schemas'

export function RegisterPage() {
  const { isConfigured, isLoading, user } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation('auth')
  const [message, setMessage] = useState<{ text: string; tone: 'error' | 'success' } | null>(null)
  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: { fullName: '', phone: '', email: '', password: '', confirmPassword: '' },
  })

  if (isLoading) return <LoadingState label={t('loading')} />
  if (user) return <Navigate to="/member" replace />

  function validationError(messageKey?: string) {
    return messageKey ? t(`validation.${messageKey}`, { defaultValue: t('validation.invalid') }) : undefined
  }

  async function onSubmit(values: RegistrationFormValues) {
    setMessage(null)
    try {
      const result = await registerAccount(values)
      if (result.requiresEmailConfirmation) {
        setMessage({ text: t('register.confirmationSent'), tone: 'success' })
        return
      }
      navigate('/member', { replace: true })
    } catch (error) {
      setMessage({ text: t(getAuthErrorKey(error)), tone: 'error' })
      if (import.meta.env.DEV) console.error('Registration failed:', error)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">{t('register.title')}</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('register.description')}</p>
      {!isConfigured && <Feedback className="mt-5" tone="error">{t('errors.configuration')}</Feedback>}
      {message && <div className="mt-5"><Feedback tone={message.tone}>{message.text}</Feedback></div>}
      <form className="mt-6 space-y-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <AuthField
          autoComplete="name"
          error={validationError(form.formState.errors.fullName?.message)}
          id="register-full-name"
          label={t('fields.fullName')}
          registration={form.register('fullName')}
          type="text"
        />
        <AuthField
          autoComplete="tel"
          error={validationError(form.formState.errors.phone?.message)}
          id="register-phone"
          label={t('fields.phone')}
          registration={form.register('phone')}
          type="tel"
        />
        <AuthField
          autoComplete="email"
          error={validationError(form.formState.errors.email?.message)}
          id="register-email"
          label={t('fields.email')}
          registration={form.register('email')}
          type="email"
        />
        <AuthField
          autoComplete="new-password"
          error={validationError(form.formState.errors.password?.message)}
          id="register-password"
          label={t('fields.password')}
          registration={form.register('password')}
          type="password"
        />
        <AuthField
          autoComplete="new-password"
          error={validationError(form.formState.errors.confirmPassword?.message)}
          id="register-confirm-password"
          label={t('fields.confirmPassword')}
          registration={form.register('confirmPassword')}
          type="password"
        />
        <Button className="w-full" disabled={form.formState.isSubmitting || !isConfigured} type="submit">
          {form.formState.isSubmitting ? t('submitting') : t('register.submit')}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t('register.hasAccount')}{' '}
        <Link className="font-medium text-primary underline-offset-4 hover:underline" to="/login">
          {t('login.title')}
        </Link>
      </p>
    </div>
  )
}
