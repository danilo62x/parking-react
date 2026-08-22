import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import OccupancyBar from './OccupancyBar'
import { effectiveState, occupancyOf, sectorOf } from '@/data/query'
import { SPOT_STATE_STYLE, VEHICLE_ICON, floorKey } from '@/lib/parking'
import type { Lot, Spot, SpotState, Ticket } from '@/data/types'

interface Props {
  lot: Lot
  spots: Spot[]
  tickets: Ticket[]
  /** Estado destacado; as demais vagas ficam esmaecidas. */
  highlight?: SpotState | 'todos'
  selectedId?: number | null
  onSelect?: (spot: Spot) => void
  /** Versão reduzida usada na página pública da unidade. */
  compact?: boolean
}

/**
 * Mapa de vagas em grade por setor e andar. Cada vaga mostra o estado real
 * (derivado dos tickets abertos) e responde ao clique. A grade rola dentro
 * do próprio contêiner — nunca empurra a página no celular.
 */
export default function SpotMap({
  lot,
  spots,
  tickets,
  highlight = 'todos',
  selectedId = null,
  onSelect,
  compact = false,
}: Props) {
  const { t } = useTranslation()

  const sectors = lot.sectors
    .map((sector) => ({ sector, rows: spots.filter((s) => s.sectorId === sector.id) }))
    .filter((group) => group.rows.length > 0)

  if (!sectors.length) {
    return <EmptyState icon="grid" title={t('map.emptyTitle')} description={t('map.emptyDesc')} />
  }

  return (
    <div className="space-y-6">
      {sectors.map(({ sector, rows }) => {
        const occ = occupancyOf(rows, tickets)
        const floor = floorKey(sector.floor)
        return (
          <section key={sector.id} className="surface-card rounded-2xl border p-4 sm:p-5">
            <header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-heading">
                  {t('map.sector', { name: sector.name })}
                </h3>
                <p className="text-xs text-muted">
                  {t(`map.floor.${floor.key}`, floor.params)} · {t('map.spotsTotal', { count: rows.length })}
                </p>
              </div>
              <div className="w-full sm:w-56">
                <OccupancyBar occupancy={occ} showLegend={false} size="sm" />
                <p className="mt-1.5 text-right text-xs text-muted">
                  {t('map.freeOfTotal', { free: occ.free, total: occ.total })}
                </p>
              </div>
            </header>

            <div className="-mx-1 overflow-x-auto px-1 pb-1">
              <div
                className={`grid gap-2 ${
                  compact
                    ? 'grid-cols-[repeat(auto-fill,minmax(56px,1fr))]'
                    : 'grid-cols-[repeat(auto-fill,minmax(72px,1fr))]'
                }`}
                style={{ minWidth: compact ? '280px' : '340px' }}
              >
                {rows.map((spot) => {
                  const state = effectiveState(spot, tickets)
                  const style = SPOT_STATE_STYLE[state]
                  const dimmed = highlight !== 'todos' && highlight !== state
                  const selected = selectedId === spot.id
                  const sec = sectorOf(lot, spot.sectorId)
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => onSelect?.(spot)}
                      disabled={!onSelect}
                      title={`${spot.code} · ${t(`spotState.${state}`)} · ${t(`vehicle.${spot.type}`)}${
                        sec ? ` · ${sec.name}` : ''
                      }`}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-[11px] font-semibold transition ${
                        style.chip
                      } ${dimmed ? 'opacity-30' : ''} ${
                        selected ? 'ring-2 ring-brand-500 ring-offset-1 dark:ring-offset-gray-900' : ''
                      } ${onSelect ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      <IconBase name={VEHICLE_ICON[spot.type]} size={compact ? 13 : 15} strokeWidth={2} />
                      <span className="truncate">{spot.code}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}
