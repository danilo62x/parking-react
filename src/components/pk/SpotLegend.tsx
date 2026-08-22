import { useTranslation } from 'react-i18next'
import { SPOT_STATES, SPOT_STATE_STYLE } from '@/lib/parking'
import type { SpotState } from '@/data/types'

interface Props {
  value?: SpotState | 'todos'
  onChange?: (value: SpotState | 'todos') => void
}

/** Legenda de cores do mapa; quando recebe `onChange` vira filtro. */
export default function SpotLegend({ value = 'todos', onChange }: Props) {
  const { t } = useTranslation()
  const items: (SpotState | 'todos')[] = ['todos', ...SPOT_STATES]

  return (
    <div className="flex flex-wrap items-center gap-2">
      {items.map((item) => {
        const active = value === item
        const dot = item === 'todos' ? 'bg-gradient-to-r from-brand-500 to-success-400' : SPOT_STATE_STYLE[item].dot
        return (
          <button
            key={item}
            type="button"
            disabled={!onChange}
            onClick={() => onChange?.(item)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              active
                ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                : 'border-themed text-muted hover:text-heading'
            } ${onChange ? '' : 'cursor-default'}`}
          >
            <span className={`h-2 w-2 rounded-full ${dot}`} />
            {item === 'todos' ? t('map.allStates') : t(`spotState.${item}`)}
          </button>
        )
      })}
    </div>
  )
}
