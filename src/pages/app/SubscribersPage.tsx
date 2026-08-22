import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { useUiStore } from '@/stores/ui'
import {
  CASH_METHODS,
  effectiveState,
  isValidPlate,
  lotById,
  normalizePlate,
  pendingSubscribers,
  spotsOfLot,
  subscriberStatus,
  type SubscriberStatus,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import { METHOD_ICON, VEHICLE_TYPES } from '@/lib/parking'
import type { PayMethod, Subscriber, SubscriberPlan, VehicleType } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import ModalBase from '@/components/ui/ModalBase'
import Pagination from '@/components/ui/Pagination'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import SwitchToggle from '@/components/ui/SwitchToggle'
import KpiCard from '@/components/pk/KpiCard'
import PlateTag from '@/components/pk/PlateTag'
import StatusPill from '@/components/pk/StatusPill'
import VehicleTag from '@/components/pk/VehicleTag'

const PLANS: SubscriberPlan[] = ['mensal', 'trimestral', 'vaga-fixa']
const STATUSES: SubscriberStatus[] = ['em-dia', 'a-vencer', 'vencido', 'inativo']
const PER_PAGE = 8

interface FormState {
  id: number | null
  name: string
  document: string
  phone: string
  plate: string
  type: VehicleType
  plan: SubscriberPlan
  spotId: number | null
  price: number
  dueDay: number
  active: boolean
}

const EMPTY_FORM: FormState = {
  id: null,
  name: '',
  document: '',
  phone: '',
  plate: '',
  type: 'carro',
  plan: 'mensal',
  spotId: null,
  price: 340,
  dueDay: 10,
  active: true,
}

export default function SubscribersPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('subscribers.title'))

  const lots = useParkingStore((s) => s.lots)
  const spots = useParkingStore((s) => s.spots)
  const tickets = useParkingStore((s) => s.tickets)
  const subscribers = useParkingStore((s) => s.subscribers)
  const addSubscriber = useParkingStore((s) => s.addSubscriber)
  const updateSubscriber = useParkingStore((s) => s.updateSubscriber)
  const removeSubscriber = useParkingStore((s) => s.removeSubscriber)
  const chargeSubscriber = useParkingStore((s) => s.chargeSubscriber)

  const lotId = useDeskStore((s) => s.lotId)
  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)

  const [term, setTerm] = useState('')
  const [planFilter, setPlanFilter] = useState<string>('todos')
  const [statusFilter, setStatusFilter] = useState<string>('todos')
  const [page, setPage] = useState(1)

  const [form, setForm] = useState<FormState | null>(null)
  const [formError, setFormError] = useState('')
  const [charging, setCharging] = useState<Subscriber | null>(null)
  const [chargeMethod, setChargeMethod] = useState<PayMethod>('pix')
  const [removing, setRemoving] = useState<Subscriber | null>(null)

  const lot = lotById(lots, lotId)
  const money = (v: number) => formatCurrency(v, i18n.language)

  const ofLot = useMemo(() => subscribers.filter((s) => s.lotId === lotId), [subscribers, lotId])
  const pending = pendingSubscribers(ofLot)
  const monthlyTotal = ofLot.filter((s) => s.active).reduce((sum, s) => sum + s.price, 0)

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase()
    const plate = normalizePlate(term)
    return ofLot.filter((sub) => {
      const matchesTerm =
        !q ||
        sub.name.toLowerCase().includes(q) ||
        sub.document.includes(q) ||
        (plate.length > 0 && normalizePlate(sub.plate).includes(plate))
      const matchesPlan = planFilter === 'todos' || sub.plan === planFilter
      const matchesStatus = statusFilter === 'todos' || subscriberStatus(sub) === statusFilter
      return matchesTerm && matchesPlan && matchesStatus
    })
  }, [ofLot, term, planFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const current = Math.min(page, totalPages)
  const rows = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE)

  const availableSpots = useMemo(
    () =>
      spotsOfLot(spots, lotId).filter(
        (s) => effectiveState(s, tickets) === 'livre' || s.subscriberId === form?.id
      ),
    [spots, tickets, lotId, form?.id]
  )

  function openCreate() {
    setForm({ ...EMPTY_FORM })
    setFormError('')
  }

  function openEdit(sub: Subscriber) {
    setForm({
      id: sub.id,
      name: sub.name,
      document: sub.document,
      phone: sub.phone,
      plate: sub.plate,
      type: sub.type,
      plan: sub.plan,
      spotId: sub.spotId,
      price: sub.price,
      dueDay: sub.dueDay,
      active: sub.active,
    })
    setFormError('')
  }

  function saveForm() {
    if (!form) return
    if (form.name.trim().length < 3) {
      setFormError(t('validation.min', { count: 3 }))
      return
    }
    if (!isValidPlate(form.plate)) {
      setFormError(t('yard.errors.invalidPlate'))
      return
    }
    if (form.id === null) {
      addSubscriber({ ...form, lotId, plate: normalizePlate(form.plate) })
      notifySuccess(t('subscribers.created', { name: form.name }))
    } else {
      const { id: _id, ...patch } = form
      updateSubscriber(form.id, { ...patch, plate: normalizePlate(form.plate) })
      notifySuccess(t('subscribers.updated', { name: form.name }))
    }
    setForm(null)
  }

  function confirmCharge() {
    if (!charging) return
    const ok = chargeSubscriber(charging.id, chargeMethod)
    if (!ok) {
      notifyError(t('subscribers.chargeError'))
    } else {
      notifySuccess(t('subscribers.charged', { name: charging.name, value: money(charging.price) }))
    }
    setCharging(null)
  }

  return (
    <div>
      <PageHeader
        title={t('subscribers.title')}
        subtitle={t('subscribers.subtitle', { lot: lot?.name ?? '' })}
        action={
          <button
            type="button"
            onClick={openCreate}
            className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="plus" size={18} />
            {t('subscribers.new')}
          </button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard title={t('subscribers.kpi.active')} value={ofLot.filter((s) => s.active).length} icon="users" />
        <KpiCard
          title={t('subscribers.kpi.pending')}
          value={pending.length}
          hint={t('subscribers.kpi.pendingHint')}
          icon="alert-triangle"
          accent={pending.length > 0 ? 'warning' : 'success'}
        />
        <KpiCard
          title={t('subscribers.kpi.monthly')}
          value={money(monthlyTotal)}
          hint={t('subscribers.kpi.monthlyHint')}
          icon="banknote"
          accent="info"
        />
      </div>

      <FilterBar
        search={term}
        onSearch={(v) => {
          setTerm(v)
          setPage(1)
        }}
        searchPlaceholder={t('subscribers.searchPlaceholder')}
      >
        <FilterSelect
          value={planFilter}
          onChange={(v) => {
            setPlanFilter(v)
            setPage(1)
          }}
          label={t('subscribers.plan')}
        >
          <option value="todos">{t('common.all')}</option>
          {PLANS.map((p) => (
            <option key={p} value={p}>
              {t(`plans.planNames.${p}`)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v)
            setPage(1)
          }}
          label={t('subscribers.status')}
        >
          <option value="todos">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`subscriberStatus.${s}`)}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl border">
          <EmptyState
            icon="users"
            title={t('subscribers.emptyTitle')}
            description={t('subscribers.emptyDesc')}
            action={
              <button
                type="button"
                onClick={() => {
                  setTerm('')
                  setPlanFilter('todos')
                  setStatusFilter('todos')
                }}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
              >
                {t('common.clearFilters')}
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="surface-card overflow-hidden rounded-2xl border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-themed text-xs text-muted uppercase">
                    <th className="px-4 py-3 font-medium">{t('subscribers.name')}</th>
                    <th className="px-4 py-3 font-medium">{t('subscribers.vehicle')}</th>
                    <th className="px-4 py-3 font-medium">{t('subscribers.plan')}</th>
                    <th className="px-4 py-3 font-medium">{t('subscribers.due')}</th>
                    <th className="px-4 py-3 font-medium">{t('subscribers.price')}</th>
                    <th className="px-4 py-3 font-medium">{t('subscribers.status')}</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((sub) => {
                    const status = subscriberStatus(sub)
                    const spot = sub.spotId ? spots.find((s) => s.id === sub.spotId) : undefined
                    return (
                      <tr key={sub.id} className="border-b border-themed last:border-0">
                        <td className="px-4 py-3">
                          <p className="font-medium text-heading">{sub.name}</p>
                          <p className="truncate text-xs text-muted">{sub.phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <PlateTag plate={sub.plate} size="sm" />
                          <div className="mt-1">
                            <VehicleTag type={sub.type} />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-body">
                          {t(`plans.planNames.${sub.plan}`)}
                          {spot && <span className="block text-xs text-muted">{t('map.spotTitle', { code: spot.code })}</span>}
                        </td>
                        <td className="px-4 py-3 text-body">
                          {t('subscribers.dueDay', { day: sub.dueDay })}
                          <span className="block text-xs text-muted">
                            {t('subscribers.since', { date: formatDate(sub.since, i18n.language) })}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-heading">{money(sub.price)}</td>
                        <td className="px-4 py-3">
                          <StatusPill status={status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {status !== 'em-dia' && status !== 'inativo' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCharging(sub)
                                  setChargeMethod('pix')
                                }}
                                className="flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-3 text-xs font-medium text-white transition hover:bg-brand-600"
                              >
                                <IconBase name="banknote" size={15} />
                                {t('subscribers.charge')}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEdit(sub)}
                              title={t('common.edit')}
                              aria-label={t('common.edit')}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-600"
                            >
                              <IconBase name="edit" size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRemoving(sub)}
                              title={t('common.delete')}
                              aria-label={t('common.delete')}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500"
                            >
                              <IconBase name="trash" size={15} />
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

          <div className="mt-5">
            <Pagination page={current} totalPages={totalPages} onChange={setPage} />
          </div>
        </>
      )}

      {/* ---------------- Formulário ---------------- */}
      <ModalBase
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? t('subscribers.editTitle') : t('subscribers.newTitle')}
        subtitle={t('subscribers.formSubtitle')}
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
              onClick={saveForm}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.save')}
            </button>
          </>
        )}
      >
        {form && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-heading">{t('subscribers.name')}</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-heading">{t('subscribers.document')}</span>
              <input
                value={form.document}
                onChange={(e) => setForm({ ...form, document: e.target.value })}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-heading">{t('contact.phone')}</span>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-heading">{t('yard.plate')}</span>
              <input
                value={form.plate}
                maxLength={7}
                onChange={(e) => setForm({ ...form, plate: normalizePlate(e.target.value) })}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 font-mono text-sm tracking-widest text-body uppercase"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-heading">{t('yard.vehicleType')}</span>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as VehicleType })}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {t(`vehicle.${vt}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-heading">{t('subscribers.plan')}</span>
              <select
                value={form.plan}
                onChange={(e) =>
                  setForm({
                    ...form,
                    plan: e.target.value as SubscriberPlan,
                    spotId: e.target.value === 'vaga-fixa' ? form.spotId : null,
                  })
                }
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              >
                {PLANS.map((p) => (
                  <option key={p} value={p}>
                    {t(`plans.planNames.${p}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-heading">{t('subscribers.price')}</span>
              <input
                type="number"
                min={0}
                step={10}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-heading">{t('subscribers.dueLabel')}</span>
              <input
                type="number"
                min={1}
                max={28}
                value={form.dueDay}
                onChange={(e) => setForm({ ...form, dueDay: Number(e.target.value) })}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </label>
            {form.plan === 'vaga-fixa' && (
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm font-medium text-heading">{t('subscribers.fixedSpot')}</span>
                <select
                  value={form.spotId ?? ''}
                  onChange={(e) => setForm({ ...form, spotId: e.target.value ? Number(e.target.value) : null })}
                  className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
                >
                  <option value="">{t('subscribers.noFixedSpot')}</option>
                  {availableSpots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {t(`vehicle.${s.type}`)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-themed px-3 py-2.5 sm:col-span-2">
              <span className="min-w-0 text-sm text-body">{t('subscribers.activeLabel')}</span>
              <SwitchToggle checked={form.active} onChange={(v) => setForm({ ...form, active: v })} />
            </div>
            {formError && (
              <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600 sm:col-span-2 dark:bg-error-500/15 dark:text-error-500">
                {formError}
              </p>
            )}
          </div>
        )}
      </ModalBase>

      {/* ---------------- Cobrança ---------------- */}
      <ModalBase
        open={Boolean(charging)}
        onClose={() => setCharging(null)}
        title={t('subscribers.chargeTitle')}
        subtitle={charging ? t('subscribers.chargeSubtitle', { name: charging.name }) : ''}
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
              onClick={confirmCharge}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('subscribers.confirmCharge')}
            </button>
          </>
        )}
      >
        {charging && (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-3 rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-800/60">
              <span className="text-sm text-muted">{t('subscribers.amountDue')}</span>
              <span className="text-title-sm font-bold text-heading">{money(charging.price)}</span>
            </div>
            <div>
              <span className="mb-2 block text-sm font-medium text-heading">{t('yard.method')}</span>
              <div className="grid grid-cols-2 gap-2">
                {CASH_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setChargeMethod(m)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      chargeMethod === m
                        ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                        : 'border-themed text-muted hover:border-brand-300'
                    }`}
                  >
                    <IconBase name={METHOD_ICON[m]} size={15} />
                    <span className="truncate">{t(`payMethod.${m}`)}</span>
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-muted">{t('subscribers.chargeNote')}</p>
          </div>
        )}
      </ModalBase>

      {/* ---------------- Exclusão ---------------- */}
      <ModalBase
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title={t('subscribers.removeTitle')}
        subtitle={removing ? t('subscribers.removeSubtitle', { name: removing.name }) : ''}
        size="sm"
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
              onClick={() => {
                if (removing) {
                  removeSubscriber(removing.id)
                  notifySuccess(t('subscribers.removed', { name: removing.name }))
                }
                setRemoving(null)
              }}
              className="rounded-lg bg-error-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-error-600"
            >
              {t('common.delete')}
            </button>
          </>
        )}
      >
        <p className="text-sm text-body">{t('subscribers.removeConfirm')}</p>
      </ModalBase>
    </div>
  )
}
