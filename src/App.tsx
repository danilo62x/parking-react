import { useEffect, lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import PublicLayout from '@/components/layout/PublicLayout'
import AppLayout from '@/components/layout/AppLayout'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'

// Site público
const HomePage = lazy(() => import('@/pages/public/HomePage'))
const LotsPage = lazy(() => import('@/pages/public/LotsPage'))
const LotDetailPage = lazy(() => import('@/pages/public/LotDetailPage'))
const PlansPage = lazy(() => import('@/pages/public/PlansPage'))
const ContactPage = lazy(() => import('@/pages/public/ContactPage'))

// Autenticação (layout em branco)
const LoginPage = lazy(() => import('@/pages/public/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/public/RegisterPage'))

// Operação
const DashboardPage = lazy(() => import('@/pages/app/DashboardPage'))
const YardPage = lazy(() => import('@/pages/app/YardPage'))
const MapPage = lazy(() => import('@/pages/app/MapPage'))
const SubscribersPage = lazy(() => import('@/pages/app/SubscribersPage'))
const RatesPage = lazy(() => import('@/pages/app/RatesPage'))
const CashPage = lazy(() => import('@/pages/app/CashPage'))
const SettingsPage = lazy(() => import('@/pages/app/SettingsPage'))
const NotFoundPage = lazy(() => import('@/pages/app/NotFoundPage'))

function RequireAuth({ children }: { children: ReactNode }) {
  const isAuth = useAuthStore((s) => s.isAuthenticated())
  const location = useLocation()
  if (!isAuth) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  }
  return <>{children}</>
}

function PageLoader() {
  return (
    <div
      className="flex h-screen w-full items-center justify-center"
      style={{ backgroundColor: 'var(--tx-body-bg)' }}
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
    </div>
  )
}

export default function App() {
  const applyTheme = useUiStore((s) => s.applyTheme)

  useEffect(() => {
    applyTheme()
    document.title = 'Vaga Livre — Estacionamento'
  }, [applyTheme])

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Site público */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/unidades" element={<LotsPage />} />
          <Route path="/unidade/:slug" element={<LotDetailPage />} />
          <Route path="/planos" element={<PlansPage />} />
          <Route path="/contato" element={<ContactPage />} />
        </Route>

        {/* Autenticação */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        {/* Operação */}
        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="patio" element={<YardPage />} />
          <Route path="mapa" element={<MapPage />} />
          <Route path="mensalistas" element={<SubscribersPage />} />
          <Route path="tarifas" element={<RatesPage />} />
          <Route path="caixa" element={<CashPage />} />
          <Route path="configuracoes" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
