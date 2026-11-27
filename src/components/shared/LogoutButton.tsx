import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { getAuthErrorKey } from '@/features/auth/services/auth-errors'
import { useAuth } from '@/features/auth/hooks/useAuth'

export function LogoutButton() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation('auth')
  const [error, setError] = useState<string | null>(null)

  async function handleSignOut() {
    setError(null)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (signOutError) {
      setError(t(getAuthErrorKey(signOutError)))
    }
  }

  return (
    <div className="flex items-center gap-2">
      {error && <span className="max-w-48 text-xs text-red-700 dark:text-red-300" role="alert">{error}</span>}
      <Button onClick={() => void handleSignOut()} size="sm" variant="outline">
        <LogOut aria-hidden="true" className="size-4" />
        {t('logout')}
      </Button>
    </div>
  )
}
