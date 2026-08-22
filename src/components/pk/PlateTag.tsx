import { formatPlate } from '@/data/query'

interface Props {
  plate: string
  size?: 'sm' | 'md'
}

/** Placa em caixa alta com cara de placa — formatada, nunca gravada com traço. */
export default function PlateTag({ plate, size = 'md' }: Props) {
  const dim = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
  return (
    <span
      className={`inline-flex items-center rounded-md border border-themed bg-gray-50 font-mono font-semibold tracking-widest text-heading dark:bg-gray-800 ${dim}`}
    >
      {formatPlate(plate)}
    </span>
  )
}
