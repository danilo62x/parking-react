import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { VEHICLE_ICON } from '@/lib/parking'
import type { VehicleType } from '@/data/types'

interface Props {
  type: VehicleType
  /** Só o ícone, sem o rótulo (usado em listas apertadas). */
  iconOnly?: boolean
  size?: number
}

export default function VehicleTag({ type, iconOnly = false, size = 15 }: Props) {
  const { t } = useTranslation()
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-body" title={t(`vehicle.${type}`)}>
      <IconBase name={VEHICLE_ICON[type]} size={size} className="shrink-0 text-brand-500" />
      {!iconOnly && <span className="truncate">{t(`vehicle.${type}`)}</span>}
    </span>
  )
}
