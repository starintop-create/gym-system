import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { Button } from '@/components/ui/button'
import { AuthField } from '@/features/auth/components/AuthField'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { profileSchema, type ProfileFormValues } from '../schemas/profile-schema'
import { saveProfile } from '../services/profile-service'

export function ProfilePage() {
  const { isLoading, profile, profileError, user } = useAuth()
  const queryClient = useQueryClient()
  const { t } = useTranslation('profile')
  const [notice, setNotice] = useState<{ text: string; tone: 'error' | 'success' } | null>(null)
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: '', phone: '' },
  })

  useEffect(() => {
    if (profile) {
      form.reset({ full_name: profile.full_name, phone: profile.phone })
    }
  }, [form, profile])

  if (isLoading) return <LoadingState label={t('loading')} />
  if (profileError || !profile || !user) {
    return (
      <section className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
        <Feedback role="alert" tone="error">{t('missingProfile')}</Feedback>
      </section>
    )
  }

  async function onSubmit(values: ProfileFormValues) {
    if (!user) {
      setNotice({ text: t('saveFailed'), tone: 'error' })
      return
    }
    setNotice(null)
    try {
      await saveProfile(user.id, values)
      await queryClient.invalidateQueries({ queryKey: ['auth', 'profile', user.id] })
      setNotice({ text: t('saved'), tone: 'success' })
    } catch (error) {
      if (import.meta.env.DEV) console.error('Profile update failed:', error)
      setNotice({ text: t('saveFailed'), tone: 'error' })
    }
  }

  const fullNameError = form.formState.errors.full_name?.message
  const phoneError = form.formState.errors.phone?.message

  return (
    <section className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
      <h1 className="text-2xl font-semibold">{t('title')}</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('description')}</p>
      {notice && <div className="mt-5"><Feedback tone={notice.tone}>{notice.text}</Feedback></div>}
      <form className="mt-6 space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-7" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <div className="space-y-2">
          <label className="block text-sm font-medium" htmlFor="profile-email">{t('email')}</label>
          <input
            autoComplete="email"
            className="h-11 w-full rounded-lg border border-border bg-muted px-3 text-sm text-muted-foreground"
            id="profile-email"
            readOnly
            value={user.email ?? ''}
          />
          <p className="text-xs text-muted-foreground">{t('emailReadOnly')}</p>
        </div>
        <AuthField
          autoComplete="name"
          error={fullNameError ? t(`validation.${fullNameError}`, { defaultValue: t('validation.invalid') }) : undefined}
          id="profile-full-name"
          label={t('fullName')}
          registration={form.register('full_name')}
          type="text"
        />
        <AuthField
          autoComplete="tel"
          error={phoneError ? t(`validation.${phoneError}`, { defaultValue: t('validation.invalid') }) : undefined}
          id="profile-phone"
          label={t('phone')}
          registration={form.register('phone')}
          type="tel"
        />
        <Button disabled={form.formState.isSubmitting} type="submit">
          {form.formState.isSubmitting ? t('saving') : t('save')}
        </Button>
      </form>
    </section>
  )
}
