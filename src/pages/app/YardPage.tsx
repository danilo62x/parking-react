import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { useUiStore } from '@/stores/ui'
import {
  CASH_METHODS,
  computeCharge,
  effectiveState,
  formatStay,
  lotById,
  normalizePlate,
  openTickets,
  rateFor,
  sectorOf,
  spotById,
  spotsOfLot,
  stayMinutes,
  subscriberByPlate,
  subscriberById,
  suggestSpot,
} from '@/data/query'
import { formatCurrency, formatTime } from '@/lib/format'
import { METHOD_ICON, VEHICLE_ICON, VEHICLE_TYPES } from '@/lib/parking'
import type { PayMethod, Ticket, VehicleType } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import ModalBase from '@/components/ui/ModalBase'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import PlateField from '@/components/pk/PlateField'
import PlateTag from '@/components/pk/PlateTag'
import VehicleTag from '@/components/pk/VehicleTag'
import ChargeBreakdown from '@/components/pk/ChargeBreakdown'

export default function YardPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('yard.title'))
  const now = useNow(30000)

  const lots = useParkingStore((s) => s.lots)
  const spots = useParkingStore((s) => s.spots)
  const tickets = useParkingStore((s) => s.tickets)
  const subscribers = useParkingStore((s) => s.subscribers)
  const rates = useParkingStore((s) => s.rates)
  const enterVehicle = useParkingStore((s) => s.enterVehicle)
  const exitVehicle = useParkingStore((s) => s.exitVehicle)
  const moveTicket = useParkingStore((s) => s.moveTicket)

  const lotId = useDeskStore((s) => s.lotId)
  const draft = useDeskStore((s) => s.draft)
  const patchDraft = useDeskStore((s) => s.patchDraft)
  const resetDraft = useDeskStore((s) => s.resetDraft)
  const search = useDeskStore((s) => s.search)
  const setSearch = useDeskStore((s) => s.setSearch)
  const typeFilter = useDeskStore((s) => s.typeFilter)
  const setTypeFilter = useDeskStore((s) => s.setTypeFilter)
  const clearFilters = useDeskStore((s) => s.clearFilters)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)
  const notifyWarning = useUiStore((s) => s.notifyWarning)

  const [entryError, setEntryError] = useState<string>('')
  const [exitTicket, setExitTicket] = useState<Ticket | null>(null)
  const [method, setMethod] = useState<PayMethod>('pix')
  const [moveTarget, setMoveTarget] = useState<Ticket | null>(null)
  const [moveSpotId, setMoveSpotId] = useState<number | ''>('')

  const lot = lotById(lots, lotId)
  const money = (v: number) => formatCurrency(v, i18n.language)

  const inside = useMemo(
    () => openTickets(tickets, lotId).sort((a, b) => b.entryAt.localeCompare(a.entryAt)),
    [tickets, lotId]
  )

  const filtered = useMemo(() => {
    const q = normalizePlate(search)
    return inside.filter((ticket) => {
      const matchesPlate = !q || normalizePlate(ticket.plate).includes(q)
      const matchesType = typeFilter === 'todos' || ticket.type === typeFilter
      return matchesPlate && matchesType
    })
  }, [inside, search, typeFilter])

  // A vaga sugerida é sempre recalculada: livre, compatível e mais próxima.
  const suggestion = useMemo(
    () => suggestSpot(spots, tickets, lotId, draft.type, lot),
    [spots, tickets, lotId, draft.type, lot]
  )

  const chosenSpot = draft.spotId ? spotById(spots, draft.spotId) : suggestion
  const draftSubscriber = draft.plate.length >= 7 ? subscriberByPlate(subscribers, draft.plate) : undefined

  const freeSpots = useMemo(
    () => spotsOfLot(spots, lotId).filter((s) => effectiveState(s, tickets) === 'livre'),
    [spots, tickets, lotId]
  )

  // ---- Entrada -----------------------------------------------------------
  function handleEnter() {
    setEntryError('')
    const result = enterVehicle({
      lotId,
      plate: draft.plate,
      type: draft.type,
      spotId: draft.spotId,
      note: draft.note,
    })
    if (!result.ok) {
      const message = t(`yard.errors.${result.error ?? 'invalidPlate'}`)
      setEntryError(message)
      if (result.error === 'noSpot') notifyWarning(t('yard.errors.noSpotToast', { type: t(`vehicle.${draft.type}`) }))
      else notifyError(message)
      return
    }
    notifySuccess(t('yard.entrySuccess', { plate: result.ticket!.plate, spot: result.spot!.code }))
    resetDraft()
  }

  // ---- Saída -------------------------------------------------------------
  const exitCharge = exitTicket
    ? computeCharge({
        rate: rateFor(rates, exitTicket.lotId, exitTicket.type),
        entryAt: exitTicket.entryAt,
        exitAt: null,
        isSubscriber: exitTicket.subscriberId !== null,
        now,
      })
    : null

  function openExit(ticket: Ticket) {
    setExitTicket(ticket)
    setMethod(ticket.subscriberId !== null ? 'mensalista' : 'pix')
  }

  function confirmExit() {
    if (!exitTicket) return
    const result = exitVehicle(exitTicket.id, method)
    if (!result.ok) {
      notifyError(t('yard.exitError'))
      return
    }
    const closed = result.ticket!
    if (closed.method === 'mensalista') {
      notifySuccess(t('yard.exitSubscriber', { plate: closed.plate }))
    } else {
      notifySuccess(t('yard.exitSuccess', { plate: closed.plate, value: money(closed.amount ?? 0) }))
    }
    setExitTicket(null)
  }

  // ---- Trocar de vaga ----------------------------------------------------
  function confirmMove() {
    if (!moveTarget || moveSpotId === '') return
    const ok = moveTicket(moveTarget.id, Number(moveSpotId))
    if (!ok) {
      notifyError(t('yard.moveError'))
      return
    }
    const spot = spotById(spots, Number(moveSpotId))
    notifySuccess(t('yard.moveSuccess', { plate: moveTarget.plate, spot: spot?.code ?? '' }))
    setMoveTarget(null)
    setMoveSpotId('')
  }

  return (
    <div>
      <PageHeader title={t('yard.title')} subtitle={t('yard.subtitle', { lot: lot?.name ?? '' })} />

      <div className="grid gap-6 xl:grid-cols-[22rem_1fr]">
        {/* ---------------- Entrada de veículo ---------------- */}
        <section className="surface-card min-w-0 self-start rounded-2xl border p-5 shadow-theme-sm">
          <header className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success-600 dark:bg-success-500/15">
              <IconBase name="log-in" size={20} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-heading">{t('yard.entryTitle')}</h2>
              <p className="text-xs text-muted">{t('yard.entrySubtitle')}</p>
            </div>
          </header>

          <div className="space-y-4">
            <PlateField
              value={draft.plate}
              onChange={(value) => {
                patchDraft({ plate: value })
                setEntryError('')
              }}
              error={entryError || undefined}
            />

            {draftSubscriber && (
              <div className="flex items-start gap-2 rounded-lg bg-blue-light-50 px-3 py-2.5 text-xs text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500">
                <IconBase name="ticket" size={16} className="mt-0.5 shrink-0" />
                <span>{t('yard.subscriberFound', { name: draftSubscriber.name })}</span>
              </div>
            )}

            <div>
              <span className="mb-2 block text-sm font-medium text-heading">{t('yard.vehicleType')}</span>
              <div className="grid grid-cols-4 gap-2">
                {VEHICLE_TYPES.map((vt) => (
                  <button
                    key={vt}
                    type="button"
                    onClick={() => patchDraft({ type: vt, spotId: null })}
                    title={t(`vehicle.${vt}`)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-[11px] font-medium transition ${
                      draft.type === vt
                        ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                        : 'border-themed text-muted hover:border-brand-300'
                    }`}
                  >
                    <IconBase name={VEHICLE_ICON[vt]} size={18} />
                    <span className="w-full truncate text-center">{t(`vehicle.${vt}`)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="spot" className="mb-2 block text-sm font-medium text-heading">
                {t('yard.spot')}
              </label>
              <select
                id="spot"
                value={draft.spotId ?? ''}
                onChange={(e) => patchDraft({ spotId: e.target.value ? Number(e.target.value) : null })}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              >
                <option value="">{t('yard.spotAuto')}</option>
                {freeSpots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {t(`vehicle.${s.type}`)} · {sectorOf(lot, s.sectorId)?.name}
                  </option>
                ))}
              </select>

              {chosenSpot ? (
                <div className="mt-2 flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2.5 text-xs text-success-700 dark:bg-success-500/15 dark:text-success-500">
                  <IconBase name="check-circle" size={16} className="shrink-0" />
                  <span className="min-w-0">
                    {draft.spotId
                      ? t('yard.spotChosen', { spot: chosenSpot.code })
                      : t('yard.spotSuggested', { spot: chosenSpot.code, sector: sectorOf(lot, chosenSpot.sectorId)?.name ?? '' })}
                  </span>
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-2 rounded-lg bg-error-50 px-3 py-2.5 text-xs text-error-600 dark:bg-error-500/15 dark:text-error-500">
                  <IconBase name="alert-triangle" size={16} className="shrink-0" />
                  <span className="min-w-0">{t('yard.errors.noSpot')}</span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="note" className="mb-2 block text-sm font-medium text-heading">
                {t('yard.note')}
              </label>
              <input
                id="note"
                value={draft.note}
                onChange={(e) => patchDraft({ note: e.target.value })}
                placeholder={t('yard.notePlaceholder')}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleEnter}
                disabled={!chosenSpot}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <IconBase name="log-in" size={18} />
                {t('yard.registerEntry')}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDraft()
                  setEntryError('')
                }}
                className="flex h-11 items-center justify-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:text-heading"
              >
                {t('common.clear')}
              </button>
            </div>
          </div>
        </section>

        {/* ---------------- Quem está dentro ---------------- */}
        <section className="min-w-0">
          <FilterBar
            search={search}
            onSearch={setSearch}
            searchPlaceholder={t('yard.searchPlaceholder')}
            action={
              <span className="text-sm whitespace-nowrap text-muted">{t('yard.insideCount', { count: filtered.length })}</span>
            }
          >
            <FilterSelect
              value={typeFilter}
              onChange={(v) => setTypeFilter(v as VehicleType | 'todos')}
              label={t('yard.vehicleType')}
            >
              <option value="todos">{t('common.all')}</option>
              {VEHICLE_TYPES.map((vt) => (
                <option key={vt} value={vt}>
                  {t(`vehicle.${vt}`)}
                </option>
              ))}
            </FilterSelect>
          </FilterBar>

          {filtered.length === 0 ? (
            <div className="surface-card rounded-2xl border">
              <EmptyState
                icon="car"
                title={t('yard.emptyTitle')}
                description={t('yard.emptyDesc')}
                action={
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                  >
                    {t('common.clearFilters')}
                  </button>
                }
              />
            </div>
          ) : (
            <div className="surface-card overflow-hidden rounded-2xl border">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <thead>
                    <tr className="border-b border-themed text-xs text-muted uppercase">
                      <th className="px-3 py-3 font-medium">{t('yard.plate')}</th>
                      <th className="px-3 py-3 font-medium">{t('yard.spot')}</th>
                      <th className="px-3 py-3 font-medium">{t('yard.typeShort')}</th>
                      <th className="hidden px-3 py-3 font-medium 2xl:table-cell">{t('yard.entryAt')}</th>
                      <th className="px-3 py-3 font-medium">{t('yard.stay')}</th>
                      <th className="px-3 py-3 font-medium">{t('yard.due')}</th>
                      <th className="px-3 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((ticket) => {
                      const spot = spotById(spots, ticket.spotId)
                      const sub = ticket.subscriberId ? subscriberById(subscribers, ticket.subscriberId) : undefined
                      const charge = computeCharge({
                        rate: rateFor(rates, ticket.lotId, ticket.type),
                        entryAt: ticket.entryAt,
                        exitAt: null,
                        isSubscriber: Boolean(sub),
                        now,
                      })
                      return (
                        <tr key={ticket.id} className="border-b border-themed last:border-0">
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <PlateTag plate={ticket.plate} size="sm" />
                              {sub && (
                                <span className="rounded-full bg-blue-light-50 px-2 py-0.5 text-[11px] font-medium text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500">
                                  {t('subscribers.badge')}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-body">
                            <span className="font-medium text-heading">{spot?.code ?? '—'}</span>
                            <span className="block text-xs text-muted">
                              {sectorOf(lot, spot?.sectorId ?? -1)?.name ?? ''}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <VehicleTag type={ticket.type} />
                          </td>
                          <td className="hidden px-3 py-3 text-body 2xl:table-cell">{formatTime(ticket.entryAt, i18n.language)}</td>
                          <td className="px-3 py-3 font-mono text-body">
                            {formatStay(stayMinutes(ticket.entryAt, null, now))}
                          </td>
                          <td className="px-3 py-3 font-medium text-heading">
                            {charge.subscriber || charge.withinTolerance ? t('charge.free') : money(charge.total)}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setMoveTarget(ticket)
                                  setMoveSpotId('')
                                }}
                                title={t('yard.move')}
                                aria-label={t('yard.move')}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-600"
                              >
                                <IconBase name="move" size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => openExit(ticket)}
                                className="flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-3 text-xs font-medium text-white transition hover:bg-brand-600"
                              >
                                <IconBase name="log-out" size={15} />
                                {t('yard.exit')}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* ---------------- Modal de saída ---------------- */}
      <ModalBase
        open={Boolean(exitTicket)}
        onClose={() => setExitTicket(null)}
        title={t('yard.exitTitle')}
        subtitle={exitTicket ? t('yard.exitSubtitle', { spot: spotById(spots, exitTicket.spotId)?.code ?? '' }) : ''}
        size="lg"
        footer={(close) => (
          <>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:text-heading"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={confirmExit}
              className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="check" size={16} />
              {t('yard.confirmExit')}
            </button>
          </>
        )}
      >
        {exitTicket && exitCharge && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <PlateTag plate={exitTicket.plate} />
                <VehicleTag type={exitTicket.type} />
              </div>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('yard.entryAt')}</dt>
                  <dd className="text-heading">{formatTime(exitTicket.entryAt, i18n.language)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('yard.stay')}</dt>
                  <dd className="font-mono text-heading">{formatStay(exitCharge.minutes)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('yard.spot')}</dt>
                  <dd className="text-heading">{spotById(spots, exitTicket.spotId)?.code ?? '—'}</dd>
                </div>
              </dl>

              <div>
                <span className="mb-2 block text-sm font-medium text-heading">{t('yard.method')}</span>
                {exitTicket.subscriberId !== null ? (
                  <p className="rounded-lg bg-blue-light-50 px-3 py-2.5 text-xs text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500">
                    {t('yard.methodSubscriber')}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {CASH_METHODS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMethod(m)}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                          method === m
                            ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                            : 'border-themed text-muted hover:border-brand-300'
                        }`}
                      >
                        <IconBase name={METHOD_ICON[m]} size={15} />
                        <span className="truncate">{t(`payMethod.${m}`)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <ChargeBreakdown charge={exitCharge} rate={rateFor(rates, exitTicket.lotId, exitTicket.type)} />
            </div>
          </div>
        )}
      </ModalBase>

      {/* ---------------- Modal de troca de vaga ---------------- */}
      <ModalBase
        open={Boolean(moveTarget)}
        onClose={() => setMoveTarget(null)}
        title={t('yard.moveTitle')}
        subtitle={moveTarget ? t('yard.moveSubtitle', { plate: moveTarget.plate }) : ''}
        footer={(close) => (
          <>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:text-heading"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={confirmMove}
              disabled={moveSpotId === ''}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-50"
            >
              {t('yard.confirmMove')}
            </button>
          </>
        )}
      >
        <label htmlFor="move-spot" className="mb-2 block text-sm font-medium text-heading">
          {t('yard.newSpot')}
        </label>
        <select
          id="move-spot"
          value={moveSpotId}
          onChange={(e) => setMoveSpotId(e.target.value ? Number(e.target.value) : '')}
          className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
        >
          <option value="">{t('yard.chooseSpot')}</option>
          {freeSpots.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {t(`vehicle.${s.type}`)} · {sectorOf(lot, s.sectorId)?.name}
            </option>
          ))}
        </select>
        {freeSpots.length === 0 && <p className="mt-2 text-xs text-error-500">{t('yard.errors.noSpot')}</p>}
      </ModalBase>
    </div>
  )
}
