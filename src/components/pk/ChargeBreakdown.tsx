import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { formatCurrency } from '@/lib/format'
import { formatStay } from '@/data/query'
import type { ChargeResult, Rate } from '@/data/types'

interface Props {
  charge: ChargeResult
  rate?: Rate
  /** Esconde o cabeçalho quando o cartão já tem título. */
  bare?: boolean
}

/**
 * A memória do cálculo da saída — uma linha por parcela da tarifa, não só o
 * total. Primeira faixa, faixas adicionais, teto da diária e adicional
 * noturno aparecem separados.
 */
export default function ChargeBreakdown({ charge, rate, bare = false }: Props) {
  const { t, i18n } = useTranslation()
  const money = (v: number) => formatCurrency(v, i18n.language)

  return (
    <div className="space-y-3">
      {!bare && (
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-heading">{t('charge.title')}</h4>
          <span className="text-xs text-muted">{t('charge.stay', { value: formatStay(charge.minutes) })}</span>
        </div>
      )}

      {charge.subscriber && (
        <div className="flex items-start gap-2 rounded-lg bg-blue-light-50 px-3 py-2.5 text-xs text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500">
          <IconBase name="ticket" size={16} className="mt-0.5 shrink-0" />
          <span>{t('charge.subscriberNote')}</span>
        </div>
      )}

      {charge.withinTolerance && rate && (
        <div className="flex items-start gap-2 rounded-lg bg-success-50 px-3 py-2.5 text-xs text-success-700 dark:bg-success-500/15 dark:text-success-500">
          <IconBase name="check-circle" size={16} className="mt-0.5 shrink-0" />
          <span>{t('charge.toleranceNote', { count: rate.toleranceMin })}</span>
        </div>
      )}

      <ul className="divide-y divide-themed rounded-xl border border-themed">
        {charge.lines.map((line, i) => (
          <li key={`${line.key}-${i}`} className="flex items-start justify-between gap-3 px-3.5 py-2.5">
            <span className="min-w-0 text-xs text-body">
              {t(`charge.lines.${line.key}`, {
                ...line.params,
                price: line.params?.price != null ? money(Number(line.params.price)) : undefined,
              })}
            </span>
            <span
              className={`shrink-0 font-mono text-sm font-medium ${
                line.amount < 0 ? 'text-success-600' : 'text-heading'
              }`}
            >
              {money(line.amount)}
            </span>
          </li>
        ))}
        {charge.lines.length === 0 && (
          <li className="px-3.5 py-2.5 text-xs text-muted">{t('charge.noLines')}</li>
        )}
      </ul>

      <div className="flex items-end justify-between gap-3 rounded-xl bg-gray-50 px-3.5 py-3 dark:bg-gray-800/60">
        <div className="min-w-0">
          <p className="text-xs text-muted">{t('charge.total')}</p>
          {charge.cappedByDaily && <p className="mt-0.5 text-[11px] text-success-600">{t('charge.cappedNote')}</p>}
        </div>
        <p className="shrink-0 text-title-sm font-bold text-heading">{money(charge.total)}</p>
      </div>
    </div>
  )
}
