import { ArrowLeft, ArrowRight, Dumbbell, LayoutDashboard, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher'
import { ThemeSwitcher } from '@/components/shared/ThemeSwitcher'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export function PreviewPage() {
  const { t, i18n } = useTranslation(['home', 'common'])
  const ForwardArrow = i18n.dir() === 'rtl' ? ArrowLeft : ArrowRight

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link className="flex items-center gap-3 font-semibold tracking-tight" to="/">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Dumbbell aria-hidden="true" className="size-5" />
            </span>
            <span>{t('common:brand')}</span>
          </Link>
          <div className="flex items-center gap-2">
            <nav className="hidden items-center gap-2 sm:flex">
              <Button asChild size="sm" variant="ghost">
                <Link to="/login">{t('signIn')}</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/register">{t('register')}</Link>
              </Button>
            </nav>
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl justify-end gap-2 px-5 pb-3 sm:hidden">
          <Button asChild size="sm" variant="ghost">
            <Link to="/login">{t('signIn')}</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/register">{t('register')}</Link>
          </Button>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pt-20">
        <section className="max-w-3xl">
          <p className="mb-4 inline-flex rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            {t('eyebrow')}
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            {t('welcome')}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
            {t('description')}
          </p>
        </section>

        <section aria-labelledby="destinations-title" className="mt-12">
          <div className="mb-5">
            <h2 className="text-xl font-semibold text-foreground" id="destinations-title">
              {t('destinations')}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('destinationsDescription')}</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Card className="flex flex-col p-6 sm:p-8">
              <span className="mb-5 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <LayoutDashboard aria-hidden="true" className="size-6" />
              </span>
              <h3 className="text-lg font-semibold">{t('admin.title')}</h3>
              <p className="mt-2 grow leading-7 text-muted-foreground">{t('admin.description')}</p>
              <Button asChild className="mt-6 w-fit">
                <Link to="/admin">
                  {t('admin.action')}
                  <ForwardArrow aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            </Card>
            <Card className="flex flex-col p-6 sm:p-8">
              <span className="mb-5 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UsersRound aria-hidden="true" className="size-6" />
              </span>
              <h3 className="text-lg font-semibold">{t('member.title')}</h3>
              <p className="mt-2 grow leading-7 text-muted-foreground">{t('member.description')}</p>
              <Button asChild className="mt-6 w-fit">
                <Link to="/member">
                  {t('member.action')}
                  <ForwardArrow aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            </Card>
          </div>
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl px-5 py-5 text-sm text-muted-foreground sm:px-8">
          {t('common:footer')}
        </div>
      </footer>
    </div>
  )
}
