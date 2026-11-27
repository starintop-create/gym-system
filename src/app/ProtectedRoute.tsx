import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Feedback, LoadingState } from '@/components/feedback/Feedback'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { hasPermission, resolveRouteAccess, type PermissionKey } from '@/lib/permissions'

interface ProtectedRouteProps {
  permission?: PermissionKey
  ownerOnly?: boolean
}

export function ProtectedRoute({ permission, ownerOnly = false }: ProtectedRouteProps) {
  const auth = useAuth()
  const location = useLocation()
  const { t } = useTranslation('common')
  const needsAuthorization = ownerOnly || Boolean(permission)
  const access = resolveRouteAccess({
    loading: auth.isLoading,
    authenticated: Boolean(auth.user),
    permissionError: needsAuthorization && auth.permissionsError,
    permissionGranted: ownerOnly
      ? auth.isOwner
      : permission
        ? hasPermission(auth.permissions, permission)
        : true,
  })

  if (access === 'loading') return <LoadingState label={t('loading')} />
  if (access === 'login') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  if (access === 'error') {
    return <Feedback role="alert" tone="error">{t('authorizationUnavailable')}</Feedback>
  }
  if (access === 'denied') {
    return <Navigate to="/member" replace state={{ reason: 'forbidden' }} />
  }
  return <Outlet />
}
