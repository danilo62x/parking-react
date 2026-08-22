import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import IconBase from '@/components/ui/IconBase'

export default function NotFoundPage() {
  const { t } = useTranslation()
  usePageTitle('404')
  const isAuth = useAuthStore((s) => s.user !== null)

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 text-center"
      style={{ backgroundColor: 'var(--tx-body-bg)' }}
    >
      <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
        <IconBase name="parking" size={40} />
      </span>
      <p className="mt-8 text-title-lg font-bold text-heading">404</p>
      <h1 className="mt-2 text-xl font-semibold text-heading">{t('notFound.title')}</h1>
      <p className="mt-2 max-w-md text-sm text-muted">{t('notFound.desc')}</p>
      <Link
        to={isAuth ? '/app' : '/'}
        className="mt-8 flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600"
      >
        <IconBase name="arrow-right" size={16} />
        {isAuth ? t('notFound.back') : t('notFound.home')}
      </Link>
    </div>
  )
}
