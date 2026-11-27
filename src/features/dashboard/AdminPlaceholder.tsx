import { LayoutDashboard } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function AdminPlaceholder() {
  const { t } = useTranslation('common')
  return (
    <section className="mx-auto max-w-4xl px-5 py-16 text-center sm:px-8">
      <LayoutDashboard aria-hidden="true" className="mx-auto size-10 text-primary" />
      <h1 className="mt-5 text-3xl font-semibold">{t('adminPlaceholder.title')}</h1>
      <p className="mx-auto mt-3 max-w-xl leading-7 text-muted-foreground">
        {t('adminPlaceholder.description')}
      </p>
    </section>
  )
}
