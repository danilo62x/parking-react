import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { formatCurrency } from '@/lib/format'
import { VEHICLE_ICON } from '@/lib/parking'
import type { Rate } from '@/data/types'

interface Props {
  rates: Rate[]
  /** Coluna de ação por linha (editar, por exemplo). */
  action?: (rate: Rate) => React.ReactNode
}

/** Tabela de tarifas por tipo de veículo e faixa de tempo. */
export default function RateTable({ rates, action }: Props) {
  const { t, i18n } = useTranslation()
  const money = (v: number) => formatCurrency(v, i18n.language)

  return (
    <div className="surface-card overflow-hidden rounded-2xl border">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead>
            <tr className="border-b border-themed text-xs text-muted uppercase">
              <th className="px-4 py-3 font-medium">{t('rates.vehicle')}</th>
              <th className="px-4 py-3 font-medium">{t('rates.first')}</th>
              <th className="px-4 py-3 font-medium">{t('rates.extra')}</th>
              <th className="px-4 py-3 font-medium">{t('rates.tolerance')}</th>
              <th className="px-4 py-3 font-medium">{t('rates.daily')}</th>
              <th className="px-4 py-3 font-medium">{t('rates.night')}</th>
              {action && <th className="px-4 py-3" />}
            </tr>
          </thead>
          <tbody>
            {rates.map((rate) => (
              <tr key={rate.id} className="border-b border-themed last:border-0">
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-2 font-medium text-heading">
                    <IconBase name={VEHICLE_ICON[rate.type]} size={16} className="text-brand-500" />
                    {t(`vehicle.${rate.type}`)}
                  </span>
                </td>
                <td className="px-4 py-3 text-body">
                  {t('rates.perPeriod', { count: rate.firstPeriodMin, price: money(rate.firstPrice) })}
                </td>
                <td className="px-4 py-3 text-body">
                  {t('rates.perPeriod', { count: rate.extraPeriodMin, price: money(rate.extraPrice) })}
                </td>
                <td className="px-4 py-3 text-body">{t('rates.minutes', { count: rate.toleranceMin })}</td>
                <td className="px-4 py-3 text-body">{money(rate.dailyMax)}</td>
                <td className="px-4 py-3 text-body">{rate.nightExtra > 0 ? money(rate.nightExtra) : t('common.none')}</td>
                {action && <td className="px-4 py-3 text-right">{action(rate)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
