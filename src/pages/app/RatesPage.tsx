import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { useUiStore } from '@/stores/ui'
import { computeCharge, lotById, rateFor } from '@/data/query'
import { formatCurrency } from '@/lib/format'
import { VEHICLE_TYPES } from '@/lib/parking'
import type { Rate, VehicleType } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import ModalBase from '@/components/ui/ModalBase'
import RateTable from '@/components/pk/RateTable'
import ChargeBreakdown from '@/components/pk/ChargeBreakdown'

const PRESETS = [10, 45, 90, 240, 600, 1500, 2900]

export default function RatesPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('rates.title'))

  const lots = useParkingStore((s) => s.lots)
  const rates = useParkingStore((s) => s.rates)
  const updateRate = useParkingStore((s) => s.updateRate)
  const lotId = useDeskStore((s) => s.lotId)
  const notify = useUiStore((s) => s.notifySuccess)

  const [editing, setEditing] = useState<Rate | null>(null)
  const [simType, setSimType] = useState<VehicleType>('carro')
  const [simMinutes, setSimMinutes] = useState(90)

  const lot = lotById(lots, lotId)
  const money = (v: number) => formatCurrency(v, i18n.language)
  const lotRates = useMemo(() => rates.filter((r) => r.lotId === lotId), [rates, lotId])

  // A simulação usa exatamente a mesma função da saída de veículo.
  const simulation = useMemo(() => {
    const entry = new Date(Date.now() - simMinutes * 60000)
    return computeCharge({
      rate: rateFor(rates, lotId, simType),
      entryAt: entry.toISOString(),
      exitAt: new Date().toISOString(),
    })
  }, [rates, lotId, simType, simMinutes])

  function saveRate() {
    if (!editing) return
    updateRate(editing.id, editing)
    notify(t('rates.saved', { type: t(`vehicle.${editing.type}`) }))
    setEditing(null)
  }

  const numberField = (label: string, value: number, onChange: (v: number) => void, step = 1, suffix?: string) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-heading">{label}</span>
      <div className="relative">
        <input
          type="number"
          min={0}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 pr-12 text-sm text-body"
        />
        {suffix && (
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">
            {suffix}
          </span>
        )}
      </div>
    </label>
  )

  return (
    <div>
      <PageHeader title={t('rates.title')} subtitle={t('rates.subtitle', { lot: lot?.name ?? '' })} />

      <RateTable
        rates={lotRates}
        action={(rate) => (
          <button
            type="button"
            onClick={() => setEditing({ ...rate })}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:border-brand-500 hover:text-brand-600"
          >
            <IconBase name="edit" size={15} />
            {t('common.edit')}
          </button>
        )}
      />

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="surface-card min-w-0 rounded-2xl border p-5">
          <h2 className="text-base font-semibold text-heading">{t('rates.simulatorTitle')}</h2>
          <p className="mt-1 mb-5 text-sm text-muted">{t('rates.simulatorSubtitle')}</p>

          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-heading">{t('yard.vehicleType')}</span>
              <select
                value={simType}
                onChange={(e) => setSimType(e.target.value as VehicleType)}
                className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {t(`vehicle.${vt}`)}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-heading">{t('rates.stayLabel')}</span>
                <span className="font-mono text-sm text-brand-600">{t('rates.minutes', { count: simMinutes })}</span>
              </div>
              <input
                type="range"
                min={5}
                max={2900}
                step={5}
                value={simMinutes}
                onChange={(e) => setSimMinutes(Number(e.target.value))}
                aria-label={t('rates.stayLabel')}
                className="w-full"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSimMinutes(p)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      simMinutes === p
                        ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                        : 'border-themed text-muted hover:text-heading'
                    }`}
                  >
                    {t('rates.minutes', { count: p })}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="surface-card min-w-0 rounded-2xl border p-5">
          <h2 className="mb-4 text-base font-semibold text-heading">{t('charge.title')}</h2>
          <ChargeBreakdown charge={simulation} rate={rateFor(rates, lotId, simType)} bare />
        </div>
      </section>

      <p className="mt-4 text-xs text-muted">{t('rates.footnote')}</p>

      {/* ---------------- Edição ---------------- */}
      <ModalBase
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? t('rates.editTitle', { type: t(`vehicle.${editing.type}`) }) : ''}
        subtitle={t('rates.editSubtitle')}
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
              onClick={saveRate}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.save')}
            </button>
          </>
        )}
      >
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            {numberField(
              t('rates.firstPeriod'),
              editing.firstPeriodMin,
              (v) => setEditing({ ...editing, firstPeriodMin: v }),
              5,
              t('common.minShort')
            )}
            {numberField(t('rates.firstPrice'), editing.firstPrice, (v) => setEditing({ ...editing, firstPrice: v }), 0.5)}
            {numberField(
              t('rates.extraPeriod'),
              editing.extraPeriodMin,
              (v) => setEditing({ ...editing, extraPeriodMin: v }),
              5,
              t('common.minShort')
            )}
            {numberField(t('rates.extraPrice'), editing.extraPrice, (v) => setEditing({ ...editing, extraPrice: v }), 0.5)}
            {numberField(
              t('rates.tolerance'),
              editing.toleranceMin,
              (v) => setEditing({ ...editing, toleranceMin: v }),
              5,
              t('common.minShort')
            )}
            {numberField(t('rates.daily'), editing.dailyMax, (v) => setEditing({ ...editing, dailyMax: v }), 1)}
            {numberField(t('rates.night'), editing.nightExtra, (v) => setEditing({ ...editing, nightExtra: v }), 1)}
            <div className="flex items-end">
              <p className="text-xs text-muted">{t('rates.editHint', { value: money(editing.dailyMax) })}</p>
            </div>
          </div>
        )}
      </ModalBase>
    </div>
  )
}
