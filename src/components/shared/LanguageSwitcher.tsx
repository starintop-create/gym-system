import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation('common')
  const nextLanguage = i18n.language === 'ar' ? 'en' : 'ar'

  return (
    <Button
      aria-label={t('language.switch')}
      className="gap-2"
      onClick={() => void i18n.changeLanguage(nextLanguage)}
      size="sm"
      variant="outline"
    >
      <Languages aria-hidden="true" className="size-4" />
      {t(`language.${nextLanguage}`)}
    </Button>
  )
}
