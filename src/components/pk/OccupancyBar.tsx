import { useTranslation } from 'react-i18next'
import type { Occupancy } from '@/data/types'

interface Props {
  occupancy: Occupancy
  /** Mostra a legenda numérica abaixo da barra. */
  showLegend?: boolean
  size?: 'sm' | 'md'
}

/**
 * Barra de ocupação. Recebe o resultado de `occupancyOf` — o mesmo que o mapa
 * e os KPIs usam —, nunca um número gravado.
 */
export default function OccupancyBar({ occupancy, showLegend = true, size = 'md' }: Props) {
  const { t } = useTranslation()
  const { total, occupied, free, blocked, percent } = occupancy
  const pct = (n: number) => (total ? (n / total) * 100 : 0)
  const h = size === 'sm' ? 'h-1.5' : 'h-2.5'

  return (
    <div>
      <div className={`flex w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 ${h}`}>
        <div className="bg-brand-500" style={{ width: `${pct(occupied)}%` }} title={t('spotState.ocupada')} />
        <div className="bg-gray-300 dark:bg-gray-600" style={{ width: `${pct(blocked)}%` }} title={t('map.unavailable')} />
        <div className="bg-success-400" style={{ width: `${pct(free)}%` }} title={t('spotState.livre')} />
      </div>
      {showLegend && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            {t('map.occupiedCount', { count: occupied })}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-success-400" />
            {t('map.freeCount', { count: free })}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gray-400" />
            {t('map.blockedCount', { count: blocked })}
          </span>
          <span className="ml-auto font-medium text-heading">{t('map.percent', { value: percent })}</span>
        </div>
      )}
    </div>
  )
}
