import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/useTheme'

export function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme()
  const { t } = useTranslation('common')
  const isDark = theme === 'dark'

  return (
    <Button
      aria-label={t(isDark ? 'theme.switchToLight' : 'theme.switchToDark')}
      className="gap-2"
      onClick={toggleTheme}
      size="sm"
      variant="outline"
    >
      {isDark
        ? <Sun aria-hidden="true" className="size-4" />
        : <Moon aria-hidden="true" className="size-4" />}
      <span>{t(isDark ? 'theme.light' : 'theme.dark')}</span>
    </Button>
  )
}
