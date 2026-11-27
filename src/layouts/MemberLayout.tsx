import { CreditCard, Dumbbell, UserRound } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogoutButton } from '@/components/shared/LogoutButton'
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher'
import { ThemeSwitcher } from '@/components/shared/ThemeSwitcher'

export function MemberLayout() {
  const { t } = useTranslation('common')
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link className="flex items-center gap-3 font-semibold" to="/">
            <Dumbbell aria-hidden="true" className="size-5 text-primary" />
            {t('brand')}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
            <Link aria-label={t('mySubscriptions')} className="flex size-10 items-center justify-center rounded-lg hover:bg-muted md:w-auto md:gap-2 md:px-3" to="/member/subscriptions">
              <CreditCard aria-hidden="true" className="size-4" />
              <span className="hidden text-sm font-medium md:inline">{t('mySubscriptions')}</span>
            </Link>
            <Link aria-label={t('profile')} className="flex size-10 items-center justify-center rounded-lg hover:bg-muted md:w-auto md:gap-2 md:px-3" to="/member/profile">
              <UserRound aria-hidden="true" className="size-4" />
              <span className="hidden text-sm font-medium md:inline">{t('profile')}</span>
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main><Outlet /></main>
    </div>
  )
}
