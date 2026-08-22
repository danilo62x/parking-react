import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { avatarUrl, HOW_STEPS, MONTHLY_PLANS, TESTIMONIALS, pkImage } from '@/data/mock'
import { occupancyOf, occupancyOfLot } from '@/data/query'
import { formatCurrency } from '@/lib/format'
import { VEHICLE_ICON } from '@/lib/parking'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import LotCard from '@/components/pk/LotCard'

export default function HomePage() {
  const { t, i18n } = useTranslation()
  usePageTitle()
  const navigate = useNavigate()

  const lots = useParkingStore((s) => s.lots)
  const spots = useParkingStore((s) => s.spots)
  const tickets = useParkingStore((s) => s.tickets)

  const [term, setTerm] = useState('')

  const network = occupancyOf(spots, tickets)

  const matched = useMemo(() => {
    const q = term.trim().toLowerCase()
    if (!q) return lots
    return lots.filter(
      (l) =>
        l.name.toLowerCase().includes(q) || l.city.toLowerCase().includes(q) || l.address.toLowerCase().includes(q)
    )
  }, [lots, term])

  const money = (v: number) => formatCurrency(v, i18n.language)

  return (
    <div>
      {/* ---------------- Hero ---------------- */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <img src={pkImage('hero-cidade', 1600, 900)} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-gray-900/95 via-gray-900/80 to-gray-900/40" />
        </div>

        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-success-400" />
              {t('home.heroBadge', { count: network.free })}
            </span>
            <h1 className="mt-5 text-title-md font-bold text-white sm:text-title-lg">{t('home.heroTitle')}</h1>
            <p className="mt-4 max-w-xl text-base text-gray-200 sm:text-lg">{t('home.heroSubtitle')}</p>

            <form
              className="mt-8 flex flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault()
                navigate(`/unidades?q=${encodeURIComponent(term)}`)
              }}
            >
              <div className="relative min-w-0 flex-1">
                <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-gray-400">
                  <IconBase name="map-pin" size={18} />
                </span>
                <input
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder={t('home.searchPlaceholder')}
                  aria-label={t('home.searchPlaceholder')}
                  className="focus-ring h-12 w-full rounded-xl border border-white/20 bg-white/95 pr-4 pl-11 text-sm text-gray-900 placeholder:text-gray-500 dark:bg-gray-900/90 dark:text-gray-100"
                />
              </div>
              <button
                type="submit"
                className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 text-sm font-semibold text-white transition hover:bg-brand-600"
              >
                <IconBase name="search" size={18} />
                {t('home.searchCta')}
              </button>
            </form>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4">
              {[
                { k: 'lots', v: lots.length },
                { k: 'spots', v: network.total },
                { k: 'free', v: network.free },
              ].map((item) => (
                <div key={item.k} className="min-w-0 rounded-xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
                  <dt className="truncate text-xs text-gray-300">{t(`home.stats.${item.k}`)}</dt>
                  <dd className="mt-1 text-2xl font-bold text-white">{item.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ---------------- Unidades ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-title-sm font-bold text-heading">{t('home.lotsTitle')}</h2>
            <p className="mt-1 text-sm text-muted">{t('home.lotsSubtitle')}</p>
          </div>
          <Link
            to="/unidades"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            {t('home.allLots')}
            <IconBase name="arrow-right" size={16} />
          </Link>
        </div>

        {matched.length === 0 ? (
          <EmptyState
            icon="map-pin"
            title={t('lots.emptyTitle')}
            description={t('lots.emptyDesc')}
            action={
              <button
                type="button"
                onClick={() => setTerm('')}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
              >
                {t('common.clearFilters')}
              </button>
            }
          />
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {matched.map((lot) => (
              <LotCard key={lot.id} lot={lot} spots={spots} tickets={tickets} />
            ))}
          </div>
        )}
      </section>

      {/* ---------------- Planos ---------------- */}
      <section className="border-y border-themed bg-gray-50 py-16 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-title-sm font-bold text-heading">{t('home.plansTitle')}</h2>
            <p className="mt-2 text-sm text-muted">{t('home.plansSubtitle')}</p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {MONTHLY_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`surface-card relative flex flex-col rounded-2xl border p-6 ${
                  plan.popular ? 'border-brand-500 shadow-theme-lg' : 'shadow-theme-sm'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-6 rounded-full bg-brand-500 px-3 py-1 text-[11px] font-semibold text-white">
                    {t('plans.popular')}
                  </span>
                )}
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                  <IconBase name={plan.icon} size={22} />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-heading">{t(`plans.items.${plan.id}.name`)}</h3>
                <p className="mt-1 text-sm text-muted">{t(`plans.items.${plan.id}.desc`)}</p>
                <p className="mt-4 text-title-sm font-bold text-heading">
                  {money(plan.price)}
                  <span className="ml-1 text-sm font-normal text-muted">{t('plans.perMonth')}</span>
                </p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {Array.from({ length: plan.features }, (_, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-body">
                      <IconBase name="check-circle" size={16} className="mt-0.5 shrink-0 text-success-500" />
                      <span className="min-w-0">{t(`plans.items.${plan.id}.f${i + 1}`)}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/planos"
                  className={`mt-6 flex h-11 items-center justify-center rounded-lg text-sm font-medium transition ${
                    plan.popular
                      ? 'bg-brand-500 text-white hover:bg-brand-600'
                      : 'border border-themed text-body hover:border-brand-500 hover:text-brand-600'
                  }`}
                >
                  {t('plans.subscribe')}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Como funciona ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-title-sm font-bold text-heading">{t('home.howTitle')}</h2>
          <p className="mt-2 text-sm text-muted">{t('home.howSubtitle')}</p>
        </div>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_STEPS.map((step, i) => (
            <li key={step} className="surface-card rounded-2xl border p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 text-base font-semibold text-heading">{t(`home.steps.${step}.title`)}</h3>
              <p className="mt-1.5 text-sm text-muted">{t(`home.steps.${step}.desc`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------------- Depoimentos ---------------- */}
      <section className="border-t border-themed bg-gray-50 py-16 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-title-sm font-bold text-heading">{t('home.testimonialsTitle')}</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((item) => {
              const lot = lots.find((l) => l.slug === item.lotSlug)
              const occ = lot ? occupancyOfLot(spots, tickets, lot.id) : null
              return (
                <figure key={item.id} className="surface-card flex flex-col rounded-2xl border p-6 shadow-theme-sm">
                  <div className="flex gap-0.5 text-warning-400">
                    {Array.from({ length: 5 }, (_, i) => (
                      <IconBase key={i} name="star" size={15} />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 text-sm text-body">
                    “{t(`home.testimonials.${item.id}.quote`)}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-themed pt-4">
                    <img
                      src={avatarUrl(item.seed)}
                      alt=""
                      loading="lazy"
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-heading">
                        {t(`home.testimonials.${item.id}.name`)}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {lot?.name}
                        {occ ? ` · ${t('map.percent', { value: occ.percent })}` : ''}
                      </p>
                    </div>
                  </figcaption>
                </figure>
              )
            })}
          </div>
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start gap-6 rounded-2xl bg-brand-500 p-8 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-title-sm font-bold">{t('home.ctaTitle')}</h2>
            <p className="mt-2 max-w-xl text-sm text-brand-50">{t('home.ctaSubtitle')}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              to="/planos"
              className="flex h-11 items-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
            >
              <IconBase name={VEHICLE_ICON.carro} size={18} />
              {t('plans.subscribe')}
            </Link>
            <Link
              to="/contato"
              className="flex h-11 items-center rounded-lg border border-white/40 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {t('nav.contact')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
