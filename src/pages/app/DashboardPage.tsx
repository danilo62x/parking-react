import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import {
  averageStay,
  entriesOfDay,
  exitsOfDay,
  formatStay,
  lotById,
  occupancyByHour,
  occupancyOfLot,
  openTickets,
  revenueOfDay,
  revenueSeries,
  spotById,
  stayMinutes,
  subscriberById,
} from '@/data/query'
import { formatCurrency, formatTime } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import ApexChart from '@/components/ui/ApexChart'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import KpiCard from '@/components/pk/KpiCard'
import OccupancyBar from '@/components/pk/OccupancyBar'
import PlateTag from '@/components/pk/PlateTag'
import VehicleTag from '@/components/pk/VehicleTag'

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('dashboard.title'))

  const lots = useParkingStore((s) => s.lots)
  const spots = useParkingStore((s) => s.spots)
  const tickets = useParkingStore((s) => s.tickets)
  const subscribers = useParkingStore((s) => s.subscribers)
  const lotId = useDeskStore((s) => s.lotId)

  const lot = lotById(lots, lotId)
  const money = (v: number) => formatCurrency(v, i18n.language)

  const occupancy = occupancyOfLot(spots, tickets, lotId)
  const inside = useMemo(
    () => openTickets(tickets, lotId).sort((a, b) => b.entryAt.localeCompare(a.entryAt)),
    [tickets, lotId]
  )
  const entries = entriesOfDay(tickets, lotId)
  const exits = exitsOfDay(tickets, lotId)
  const revenue = revenueOfDay(tickets, lotId)
  const avg = averageStay(tickets, lotId)

  const hourly = useMemo(() => occupancyByHour(tickets, lotId), [tickets, lotId])
  const revenue14 = useMemo(() => revenueSeries(tickets, lotId, 14), [tickets, lotId])

  return (
    <div>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle', { lot: lot?.name ?? '' })}
        action={
          <Link
            to="/app/patio"
            className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="car" size={18} />
            {t('yard.newEntry')}
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title={t('dashboard.kpi.occupancy')}
          value={t('map.percent', { value: occupancy.percent })}
          hint={t('dashboard.kpi.occupancyHint', { occupied: occupancy.occupied, total: occupancy.total })}
          icon="parking"
          accent="brand"
        >
          <OccupancyBar occupancy={occupancy} showLegend={false} size="sm" />
        </KpiCard>
        <KpiCard
          title={t('dashboard.kpi.entries')}
          value={entries.length}
          hint={t('dashboard.kpi.exitsHint', { count: exits.length })}
          icon="log-in"
          accent="success"
        />
        <KpiCard
          title={t('dashboard.kpi.revenue')}
          value={money(revenue)}
          hint={t('dashboard.kpi.revenueHint')}
          icon="banknote"
          accent="warning"
        />
        <KpiCard
          title={t('dashboard.kpi.avgStay')}
          value={formatStay(avg)}
          hint={t('dashboard.kpi.avgStayHint')}
          icon="timer"
          accent="info"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="surface-card min-w-0 rounded-2xl border p-5 xl:col-span-2">
          <header className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-heading">{t('dashboard.hourlyTitle')}</h2>
              <p className="text-xs text-muted">{t('dashboard.hourlySubtitle')}</p>
            </div>
            <span className="shrink-0 text-xs text-muted">{t('dashboard.capacity', { count: occupancy.total })}</span>
          </header>
          <ApexChart
            type="area"
            height={280}
            series={[{ name: t('dashboard.vehiclesInside'), data: hourly.map((p) => p.value) }]}
            options={{
              xaxis: { categories: hourly.map((p) => p.label), tickAmount: 8 },
              yaxis: { max: Math.max(occupancy.total, ...hourly.map((p) => p.value)) },
              fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05 } },
              stroke: { curve: 'smooth', width: 2 },
            }}
          />
        </section>

        <section className="surface-card min-w-0 rounded-2xl border p-5">
          <header className="mb-4">
            <h2 className="text-base font-semibold text-heading">{t('dashboard.revenueTitle')}</h2>
            <p className="text-xs text-muted">{t('dashboard.revenueSubtitle')}</p>
          </header>
          <ApexChart
            type="bar"
            height={280}
            series={[{ name: t('dashboard.kpi.revenue'), data: revenue14.map((p) => p.value) }]}
            options={{
              xaxis: { categories: revenue14.map((p) => p.label), tickAmount: 6 },
              plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
              yaxis: { labels: { formatter: (v: number) => money(v) } },
            }}
          />
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {/* Veículos no pátio */}
        <section className="surface-card min-w-0 rounded-2xl border">
          <header className="flex items-center justify-between gap-3 border-b border-themed px-5 py-4">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-heading">{t('dashboard.insideTitle')}</h2>
              <p className="text-xs text-muted">{t('dashboard.insideCount', { count: inside.length })}</p>
            </div>
            <Link to="/app/patio" className="shrink-0 text-sm font-medium text-brand-600 hover:text-brand-700">
              {t('common.seeAll')}
            </Link>
          </header>
          {inside.length === 0 ? (
            <EmptyState icon="car" title={t('dashboard.insideEmpty')} description={t('dashboard.insideEmptyDesc')} />
          ) : (
            <ul className="divide-y divide-themed">
              {inside.slice(0, 6).map((ticket) => {
                const spot = spotById(spots, ticket.spotId)
                const sub = ticket.subscriberId ? subscriberById(subscribers, ticket.subscriberId) : undefined
                return (
                  <li key={ticket.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlateTag plate={ticket.plate} size="sm" />
                        {sub && (
                          <span className="rounded-full bg-blue-light-50 px-2 py-0.5 text-[11px] font-medium text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500">
                            {t('subscribers.badge')}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-muted">
                        {spot?.code} · {t('yard.since', { time: formatTime(ticket.entryAt, i18n.language) })}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <VehicleTag type={ticket.type} iconOnly />
                      <p className="mt-1 font-mono text-xs text-heading">{formatStay(stayMinutes(ticket.entryAt))}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Saídas recentes */}
        <section className="surface-card min-w-0 rounded-2xl border">
          <header className="flex items-center justify-between gap-3 border-b border-themed px-5 py-4">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-heading">{t('dashboard.exitsTitle')}</h2>
              <p className="text-xs text-muted">{t('dashboard.exitsCount', { count: exits.length })}</p>
            </div>
            <Link to="/app/caixa" className="shrink-0 text-sm font-medium text-brand-600 hover:text-brand-700">
              {t('appNav.cash')}
            </Link>
          </header>
          {exits.length === 0 ? (
            <EmptyState icon="log-out" title={t('dashboard.exitsEmpty')} description={t('dashboard.exitsEmptyDesc')} />
          ) : (
            <ul className="divide-y divide-themed">
              {exits.slice(0, 6).map((ticket) => (
                <li key={ticket.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <PlateTag plate={ticket.plate} size="sm" />
                    <p className="mt-1 truncate text-xs text-muted">
                      {formatStay(stayMinutes(ticket.entryAt, ticket.exitAt))} ·{' '}
                      {t(`payMethod.${ticket.method ?? 'dinheiro'}`)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-heading">
                      {ticket.method === 'mensalista' ? t('charge.free') : money(ticket.amount ?? 0)}
                    </p>
                    <p className="text-xs text-muted">{formatTime(ticket.exitAt ?? '', i18n.language)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
