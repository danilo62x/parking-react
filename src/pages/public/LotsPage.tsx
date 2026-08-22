import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { countByType, freeByType, occupancyOfLot } from '@/data/query'
import { VEHICLE_ICON, VEHICLE_TYPES } from '@/lib/parking'
import { pkImage } from '@/data/mock'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import OccupancyBar from '@/components/pk/OccupancyBar'

export default function LotsPage() {
  const { t } = useTranslation()
  usePageTitle(t('lots.title'))
  const [params] = useSearchParams()

  const lots = useParkingStore((s) => s.lots)
  const spots = useParkingStore((s) => s.spots)
  const tickets = useParkingStore((s) => s.tickets)

  const [term, setTerm] = useState(params.get('q') ?? '')
  const [type, setType] = useState<string>('todos')

  const rows = useMemo(() => {
    const q = term.trim().toLowerCase()
    return lots
      .map((lot) => ({
        lot,
        occupancy: occupancyOfLot(spots, tickets, lot.id),
        free: freeByType(spots, tickets, lot.id),
        total: countByType(spots, lot.id),
      }))
      .filter((row) => {
        const matchesTerm =
          !q ||
          row.lot.name.toLowerCase().includes(q) ||
          row.lot.city.toLowerCase().includes(q) ||
          row.lot.address.toLowerCase().includes(q)
        const matchesType = type === 'todos' || row.total[type as keyof typeof row.total] > 0
        return matchesTerm && matchesType
      })
  }, [lots, spots, tickets, term, type])

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="max-w-2xl">
        <h1 className="text-title-sm font-bold text-heading">{t('lots.title')}</h1>
        <p className="mt-2 text-sm text-muted">{t('lots.subtitle')}</p>
      </header>

      <div className="mt-8">
        <FilterBar search={term} onSearch={setTerm} searchPlaceholder={t('lots.searchPlaceholder')}>
          <FilterSelect value={type} onChange={setType} label={t('lots.filterType')}>
            <option value="todos">{t('common.all')}</option>
            {VEHICLE_TYPES.map((vt) => (
              <option key={vt} value={vt}>
                {t(`vehicle.${vt}`)}
              </option>
            ))}
          </FilterSelect>
        </FilterBar>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon="map-pin"
          title={t('lots.emptyTitle')}
          description={t('lots.emptyDesc')}
          action={
            <button
              type="button"
              onClick={() => {
                setTerm('')
                setType('todos')
              }}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
            >
              {t('common.clearFilters')}
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {rows.map(({ lot, occupancy, free, total }) => (
            <article key={lot.id} className="surface-card overflow-hidden rounded-2xl border shadow-theme-sm">
              <div className="grid gap-0 lg:grid-cols-[18rem_1fr]">
                <Link to={`/unidade/${lot.slug}`} className="relative block h-44 overflow-hidden lg:h-full">
                  <img
                    src={pkImage(lot.seeds[1], 640, 420)}
                    alt={lot.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="min-w-0 p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold text-heading">
                        <Link to={`/unidade/${lot.slug}`} className="hover:text-brand-600">
                          {lot.name}
                        </Link>
                      </h2>
                      <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
                        <IconBase name="map-pin" size={15} className="mt-0.5 shrink-0" />
                        <span className="min-w-0">
                          {lot.address} — {lot.city}
                        </span>
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                        <IconBase name="clock" size={15} className="shrink-0" />
                        {t('lots.hours', { open: lot.openTime, close: lot.closeTime })}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold ${
                        occupancy.free > 6
                          ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
                          : 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500'
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${occupancy.free > 6 ? 'bg-success-500' : 'bg-warning-500'}`} />
                      {t('lots.freeNow', { count: occupancy.free })}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="mb-2 text-xs font-medium text-muted uppercase">{t('lots.occupancyNow')}</p>
                      <OccupancyBar occupancy={occupancy} />
                    </div>
                    <div className="min-w-0">
                      <p className="mb-2 text-xs font-medium text-muted uppercase">{t('lots.byType')}</p>
                      <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                        {VEHICLE_TYPES.filter((vt) => total[vt] > 0).map((vt) => (
                          <li key={vt} className="flex min-w-0 items-center gap-1.5 text-muted">
                            <IconBase name={VEHICLE_ICON[vt]} size={14} className="shrink-0 text-brand-500" />
                            <span className="truncate">{t(`vehicle.${vt}`)}</span>
                            <span className="ml-auto shrink-0 font-medium text-heading">
                              {free[vt]}/{total[vt]}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      to={`/unidade/${lot.slug}`}
                      className="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
                    >
                      {t('lots.seeDetails')}
                      <IconBase name="arrow-right" size={16} />
                    </Link>
                    <Link
                      to="/planos"
                      className="flex h-10 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-brand-500 hover:text-brand-600"
                    >
                      {t('nav.plans')}
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
