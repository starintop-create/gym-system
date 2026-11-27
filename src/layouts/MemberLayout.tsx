import { Dumbbell } from 'lucide-react'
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
            <Link className="hidden text-sm font-medium sm:block" to="/member/profile">{t('profile')}</Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main><Outlet /></main>
    </div>
  )
}
