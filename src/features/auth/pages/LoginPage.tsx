import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { AuthField } from '../components/AuthField'
import { useAuth } from '../hooks/useAuth'
import { getAuthErrorKey } from '../services/auth-errors'
import { signIn } from '../services/auth-service'
import { loginSchema, type LoginFormValues } from '../schemas/auth-schemas'
import {
  clearMemberCreateReloginNotice,
  hasMemberCreateReloginNotice,
} from '@/lib/auth/session-notices'

export function LoginPage() {
  const { isConfigured, isLoading, sessionError, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation('auth')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [memberCreateReloginRequired] = useState(hasMemberCreateReloginNotice)
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  useEffect(() => {
    if (memberCreateReloginRequired) clearMemberCreateReloginNotice()
  }, [memberCreateReloginRequired])

  if (isLoading) return <LoadingState label={t('loading')} />
  if (user) return <Navigate to="/member" replace />

  async function onSubmit(values: LoginFormValues) {
    setMessage(null)
    try {
      await signIn(values)
      const state = location.state as { from?: { pathname?: string; search?: string } } | null
      const destination = state?.from?.pathname
        ? `${state.from.pathname}${state.from.search ?? ''}`
        : '/member'
      navigate(destination, { replace: true })
    } catch (error) {
      setMessage(t(getAuthErrorKey(error)))
      if (import.meta.env.DEV) console.error('Sign in failed:', error)
    }
  }

  function validationError(messageKey?: string) {
    return messageKey ? t(`validation.${messageKey}`, { defaultValue: t('validation.invalid') }) : undefined
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">{t('login.title')}</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('login.description')}</p>
      {!isConfigured && <Feedback className="mt-5" tone="error">{t('errors.configuration')}</Feedback>}
      {sessionError && <div className="mt-5"><Feedback tone="error">{t('errors.sessionRestore')}</Feedback></div>}
      {memberCreateReloginRequired && (
        <div className="mt-5"><Feedback>{t('messages.adminMustSignInAgain', { ns: 'members' })}</Feedback></div>
      )}
      {message && <div className="mt-5"><Feedback tone="error">{message}</Feedback></div>}
      <form className="mt-6 space-y-5" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <AuthField
          autoComplete="email"
          error={validationError(form.formState.errors.email?.message)}
          id="login-email"
          label={t('fields.email')}
          registration={form.register('email')}
          type="email"
        />
        <AuthField
          autoComplete="current-password"
          endAdornment={
            <Button
              aria-label={t(showPassword ? 'hidePassword' : 'showPassword')}
              onClick={() => setShowPassword((visible) => !visible)}
              size="sm"
              type="button"
              variant="ghost"
            >
              {showPassword
                ? <EyeOff aria-hidden="true" className="size-4" />
                : <Eye aria-hidden="true" className="size-4" />}
            </Button>
          }
          error={validationError(form.formState.errors.password?.message)}
          id="login-password"
          label={t('fields.password')}
          registration={form.register('password')}
          type={showPassword ? 'text' : 'password'}
        />
        <div className="text-end">
          <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" to="/forgot-password">
            {t('login.forgotPassword')}
          </Link>
        </div>
        <Button className="w-full" disabled={form.formState.isSubmitting || !isConfigured} type="submit">
          {form.formState.isSubmitting ? t('submitting') : t('login.submit')}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t('login.noAccount')}{' '}
        <Link className="font-medium text-primary underline-offset-4 hover:underline" to="/register">
          {t('login.register')}
        </Link>
      </p>
    </div>
  )
}
