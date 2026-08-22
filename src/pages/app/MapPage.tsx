import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { useUiStore } from '@/stores/ui'
import {
  computeCharge,
  effectiveState,
  formatStay,
  lotById,
  occupancyOfLot,
  rateFor,
  sectorOf,
  spotsOfLot,
  stayMinutes,
  subscriberById,
  ticketOnSpot,
} from '@/data/query'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { SPOT_STATE_STYLE, floorKey } from '@/lib/parking'
import type { Spot, SpotState } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import Drawer from '@/components/ui/Drawer'
import EmptyState from '@/components/ui/EmptyState'
import { FilterSelect } from '@/components/ui/FilterBar'
import SpotMap from '@/components/pk/SpotMap'
import SpotLegend from '@/components/pk/SpotLegend'
import OccupancyBar from '@/components/pk/OccupancyBar'
import PlateTag from '@/components/pk/PlateTag'
import VehicleTag from '@/components/pk/VehicleTag'

export default function MapPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('map.title'))
  const navigate = useNavigate()
  const now = useNow(30000)

  const lots = useParkingStore((s) => s.lots)
  const spots = useParkingStore((s) => s.spots)
  const tickets = useParkingStore((s) => s.tickets)
  const subscribers = useParkingStore((s) => s.subscribers)
  const rates = useParkingStore((s) => s.rates)
  const setSpotState = useParkingStore((s) => s.setSpotState)
  const toggleBlock = useParkingStore((s) => s.toggleBlock)

  const lotId = useDeskStore((s) => s.lotId)
  const stateFilter = useDeskStore((s) => s.stateFilter)
  const setStateFilter = useDeskStore((s) => s.setStateFilter)
  const sectorFilter = useDeskStore((s) => s.sectorFilter)
  const setSectorFilter = useDeskStore((s) => s.setSectorFilter)
  const patchDraft = useDeskStore((s) => s.patchDraft)
  const notify = useUiStore((s) => s.notifySuccess)

  const [selected, setSelected] = useState<Spot | null>(null)

  const lot = lotById(lots, lotId)
  const money = (v: number) => formatCurrency(v, i18n.language)

  const visibleLot = useMemo(() => {
    if (!lot) return null
    if (sectorFilter === 'todos') return lot
    return { ...lot, sectors: lot.sectors.filter((s) => s.id === sectorFilter) }
  }, [lot, sectorFilter])

  const lotSpots = useMemo(() => spotsOfLot(spots, lotId), [spots, lotId])
  const occupancy = occupancyOfLot(spots, tickets, lotId)

  const current = selected ? spots.find((s) => s.id === selected.id) ?? null : null
  const currentState = current ? effectiveState(current, tickets) : null
  const currentTicket = current ? ticketOnSpot(tickets, current.id) : undefined
  const currentSub =
    current?.subscriberId != null ? subscriberById(subscribers, current.subscriberId) : undefined
  const currentCharge = currentTicket
    ? computeCharge({
        rate: rateFor(rates, currentTicket.lotId, currentTicket.type),
        entryAt: currentTicket.entryAt,
        exitAt: null,
        isSubscriber: currentTicket.subscriberId !== null,
        now,
      })
    : null

  function registerEntryHere(spot: Spot) {
    patchDraft({ spotId: spot.id, type: spot.type })
    setSelected(null)
    navigate('/app/patio')
  }

  return (
    <div>
      <PageHeader title={t('map.title')} subtitle={t('map.subtitle', { lot: lot?.name ?? '' })} />

      <div className="surface-card mb-5 rounded-2xl border p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <OccupancyBar occupancy={occupancy} />
          </div>
          <div className="shrink-0">
            <FilterSelect
              value={String(sectorFilter)}
              onChange={(v) => setSectorFilter(v === 'todos' ? 'todos' : Number(v))}
              label={t('map.sectorFilter')}
            >
              <option value="todos">{t('common.all')}</option>
              {lot?.sectors.map((sector) => {
                const fk = floorKey(sector.floor)
                return (
                  <option key={sector.id} value={sector.id}>
                    {sector.name} — {t(`map.floor.${fk.key}`, fk.params)}
                  </option>
                )
              })}
            </FilterSelect>
          </div>
        </div>
        <div className="mt-4 border-t border-themed pt-4">
          <SpotLegend value={stateFilter} onChange={(v) => setStateFilter(v as SpotState | 'todos')} />
        </div>
      </div>

      {!visibleLot || lotSpots.length === 0 ? (
        <div className="surface-card rounded-2xl border">
          <EmptyState icon="grid" title={t('map.emptyTitle')} description={t('map.emptyDesc')} />
        </div>
      ) : (
        <div className="max-h-[70vh] overflow-y-auto pr-1">
          <SpotMap
            lot={visibleLot}
            spots={lotSpots}
            tickets={tickets}
            highlight={stateFilter}
            selectedId={current?.id ?? null}
            onSelect={(spot) => setSelected(spot)}
          />
        </div>
      )}

      {/* ---------------- Detalhe da vaga ---------------- */}
      <Drawer
        open={Boolean(current)}
        onClose={() => setSelected(null)}
        title={current ? t('map.spotTitle', { code: current.code }) : ''}
        subtitle={
          current
            ? `${t('map.sector', { name: sectorOf(lot, current.sectorId)?.name ?? '' })} · ${t(
                `vehicle.${current.type}`
              )}`
            : ''
        }
        footer={
          current && (
            <div className="flex flex-wrap gap-2">
              {currentState === 'livre' && (
                <button
                  type="button"
                  onClick={() => registerEntryHere(current)}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
                >
                  <IconBase name="log-in" size={16} />
                  {t('map.entryHere')}
                </button>
              )}
              {currentState === 'ocupada' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null)
                    navigate('/app/patio')
                  }}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
                >
                  <IconBase name="log-out" size={16} />
                  {t('map.goToExit')}
                </button>
              )}
              {currentState === 'reservada' && (
                <button
                  type="button"
                  onClick={() => {
                    setSpotState(current.id, 'livre')
                    notify(t('map.released', { code: current.code }))
                  }}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:text-heading"
                >
                  <IconBase name="unlock" size={16} />
                  {t('map.release')}
                </button>
              )}
              {currentState !== 'ocupada' && (
                <button
                  type="button"
                  onClick={() => {
                    toggleBlock(current.id)
                    notify(
                      currentState === 'bloqueada'
                        ? t('map.unblocked', { code: current.code })
                        : t('map.blocked', { code: current.code })
                    )
                  }}
                  className="flex h-10 items-center justify-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:text-heading"
                >
                  <IconBase name={currentState === 'bloqueada' ? 'unlock' : 'lock'} size={16} />
                  {currentState === 'bloqueada' ? t('map.unblock') : t('map.block')}
                </button>
              )}
            </div>
          )
        }
      >
        {current && currentState && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-sm font-bold ${SPOT_STATE_STYLE[currentState].chip}`}
              >
                {current.code}
              </span>
              <div className="min-w-0">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${SPOT_STATE_STYLE[currentState].badge}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${SPOT_STATE_STYLE[currentState].dot}`} />
                  {t(`spotState.${currentState}`)}
                </span>
                <p className="mt-1 truncate text-xs text-muted">
                  {t(`map.floor.${floorKey(sectorOf(lot, current.sectorId)?.floor ?? 0).key}`, floorKey(sectorOf(lot, current.sectorId)?.floor ?? 0).params)}
                </p>
              </div>
            </div>

            {currentTicket && currentCharge && (
              <section className="rounded-xl border border-themed p-4">
                <h3 className="mb-3 text-sm font-semibold text-heading">{t('map.currentVehicle')}</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <PlateTag plate={currentTicket.plate} />
                  <VehicleTag type={currentTicket.type} />
                </div>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">{t('yard.entryAt')}</dt>
                    <dd className="text-heading">{formatDateTime(currentTicket.entryAt, i18n.language)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">{t('yard.stay')}</dt>
                    <dd className="font-mono text-heading">
                      {formatStay(stayMinutes(currentTicket.entryAt, null, now))}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">{t('yard.due')}</dt>
                    <dd className="font-semibold text-heading">
                      {currentCharge.subscriber || currentCharge.withinTolerance
                        ? t('charge.free')
                        : money(currentCharge.total)}
                    </dd>
                  </div>
                </dl>
              </section>
            )}

            {currentSub && (
              <section className="rounded-xl border border-themed p-4">
                <h3 className="mb-2 text-sm font-semibold text-heading">{t('map.fixedSpot')}</h3>
                <p className="text-sm text-body">{currentSub.name}</p>
                <p className="mt-1 text-xs text-muted">
                  {t(`plans.planNames.${currentSub.plan}`)} · {money(currentSub.price)}
                </p>
              </section>
            )}

            {currentState === 'livre' && (
              <p className="rounded-xl bg-success-50 px-4 py-3 text-sm text-success-700 dark:bg-success-500/15 dark:text-success-500">
                {t('map.freeHint')}
              </p>
            )}
            {currentState === 'bloqueada' && (
              <p className="rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                {t('map.blockedHint')}
              </p>
            )}
          </div>
        )}
      </Drawer>
    </div>
  )
}
