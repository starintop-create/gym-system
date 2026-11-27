import { ClipboardList, CirclePlus, Dumbbell, LayoutDashboard, Package } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogoutButton } from '@/components/shared/LogoutButton'
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher'
import { ThemeSwitcher } from '@/components/shared/ThemeSwitcher'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { hasPermission } from '@/lib/permissions'

export function AdminLayout() {
  const { t } = useTranslation('common')
  const { isOwner, permissions } = useAuth()
  const canViewMembers = hasPermission(permissions, 'members.view')
  const canViewSubscriptions = hasPermission(permissions, 'subscriptions.view')
  const canCreateSubscriptions = hasPermission(permissions, 'subscriptions.create')
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link className="flex items-center gap-3 font-semibold" to="/">
            <Dumbbell aria-hidden="true" className="size-5 text-primary" />
            {t('brand')}
          </Link>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-1 sm:gap-2">
            {canViewMembers && (
              <Link
                aria-label={t('dashboard')}
                className="flex size-10 items-center justify-center rounded-lg hover:bg-muted md:w-auto md:gap-2 md:px-3"
                title={t('dashboard')}
                to="/admin"
              >
                <LayoutDashboard aria-hidden="true" className="size-4" />
                <span className="hidden text-sm font-medium md:inline">{t('dashboard')}</span>
              </Link>
            )}
            {canViewSubscriptions && (
              <>
                <Link aria-label={t('subscriptionPlans')} className="flex size-10 items-center justify-center rounded-lg hover:bg-muted md:w-auto md:gap-2 md:px-3" to="/admin/plans">
                  <Package aria-hidden="true" className="size-4" />
                  <span className="hidden text-sm font-medium md:inline">{t('subscriptionPlans')}</span>
                </Link>
                <Link aria-label={t('subscriptions')} className="flex size-10 items-center justify-center rounded-lg hover:bg-muted md:w-auto md:gap-2 md:px-3" to="/admin/subscriptions">
                  <ClipboardList aria-hidden="true" className="size-4" />
                  <span className="hidden text-sm font-medium md:inline">{t('subscriptions')}</span>
                </Link>
              </>
            )}
            {canCreateSubscriptions && (
              <Link aria-label={t('addSubscription')} className="flex size-10 items-center justify-center rounded-lg hover:bg-muted md:w-auto md:gap-2 md:px-3" to="/admin/subscriptions/new">
                <CirclePlus aria-hidden="true" className="size-4" />
                <span className="hidden text-sm font-medium md:inline">{t('addSubscription')}</span>
              </Link>
            )}
            {canCreateSubscriptions && !canViewSubscriptions && (
              <Link aria-label={t('addPlan')} className="flex size-10 items-center justify-center rounded-lg hover:bg-muted md:w-auto md:gap-2 md:px-3" to="/admin/plans/new">
                <Package aria-hidden="true" className="size-4" />
                <span className="hidden text-sm font-medium md:inline">{t('addPlan')}</span>
              </Link>
            )}
            <LanguageSwitcher />
            <ThemeSwitcher />
            {isOwner && <Link className="hidden text-sm font-medium sm:block" to="/admin/roles">{t('roleManagement')}</Link>}
            <LogoutButton />
          </div>
        </div>
      </header>
      <main><Outlet /></main>
    </div>
  )
}
