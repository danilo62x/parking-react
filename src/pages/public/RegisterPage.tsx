import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import IconBase from '@/components/ui/IconBase'
import AuthShell from './AuthShell'

export default function RegisterPage() {
  const { t } = useTranslation()
  usePageTitle(t('auth.registerTitle'))
  const [name, setName] = useState('')
  const [org, setOrg] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [loading, setLoading] = useState(false)

  const register = useAuthStore((s) => s.register)
  const notify = useUiStore((s) => s.notifySuccess)
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    const ok = await register(name, email, password)
    setLoading(false)
    if (ok) {
      notify(t('auth.registerSuccess'))
      navigate('/app')
    }
  }

  const input =
    'h-11 w-full rounded-lg border border-themed bg-gray-50 px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring dark:bg-gray-900'

  return (
    <AuthShell
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      footer={
        <>
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-medium text-brand-500 hover:text-brand-600">
            {t('auth.loginLink')}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-heading">{t('auth.name')}</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-heading">{t('auth.organization')}</label>
          <input value={org} onChange={(e) => setOrg(e.target.value)} className={input} />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-heading">{t('auth.email')}</label>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-heading">{t('auth.password')}</label>
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={input} />
        </div>
        <label className="flex items-center gap-2 text-sm text-body">
          <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="h-4 w-4 rounded border-themed accent-brand-500" />
          {t('auth.terms')}
        </label>
        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 focus-ring disabled:opacity-60"
        >
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <>
              <IconBase name="check" size={18} />
              {t('auth.registerCta')}
            </>
          )}
        </button>
      </form>
    </AuthShell>
  )
}
