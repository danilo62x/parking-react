import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import OccupancyBar from './OccupancyBar'
import { pkImage } from '@/data/mock'
import { freeByType, occupancyOfLot } from '@/data/query'
import { VEHICLE_ICON, VEHICLE_TYPES } from '@/lib/parking'
import type { Lot, Spot, Ticket } from '@/data/types'

interface Props {
  lot: Lot
  spots: Spot[]
  tickets: Ticket[]
}

/** Cartão de unidade do site público, com disponibilidade calculada agora. */
export default function LotCard({ lot, spots, tickets }: Props) {
  const { t } = useTranslation()
  const occupancy = occupancyOfLot(spots, tickets, lot.id)
  const free = freeByType(spots, tickets, lot.id)

  return (
    <article className="surface-card group flex flex-col overflow-hidden rounded-2xl border shadow-theme-sm transition hover:shadow-theme-lg">
      <Link to={`/unidade/${lot.slug}`} className="relative block aspect-[16/9] overflow-hidden">
        <img
          src={pkImage(lot.seeds[0], 800, 450)}
          alt={lot.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-gray-800 backdrop-blur dark:bg-gray-900/85 dark:text-gray-100">
          <span className={`h-2 w-2 rounded-full ${occupancy.free > 6 ? 'bg-success-500' : 'bg-warning-500'}`} />
          {t('lots.freeNow', { count: occupancy.free })}
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold text-heading">
            <Link to={`/unidade/${lot.slug}`} className="hover:text-brand-600">
              {lot.name}
            </Link>
          </h3>
          <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
            <IconBase name="map-pin" size={15} className="mt-0.5 shrink-0" />
            <span className="min-w-0">
              {lot.address} — {lot.city}
            </span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <IconBase name="clock" size={15} className="shrink-0" />
            {lot.openTime} — {lot.closeTime}
          </p>
        </div>

        <OccupancyBar occupancy={occupancy} showLegend={false} size="sm" />

        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
          {VEHICLE_TYPES.filter((type) => free[type] > 0 || type === 'carro').map((type) => (
            <li key={type} className="inline-flex items-center gap-1.5">
              <IconBase name={VEHICLE_ICON[type]} size={14} className="text-brand-500" />
              {t(`vehicle.${type}`)}: <span className="font-medium text-heading">{free[type]}</span>
            </li>
          ))}
        </ul>

        <Link
          to={`/unidade/${lot.slug}`}
          className="mt-auto flex h-10 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:border-brand-500 hover:text-brand-600"
        >
          {t('lots.seeDetails')}
          <IconBase name="arrow-right" size={16} />
        </Link>
      </div>
    </article>
  )
}
