import type { PayMethod, SpotState, VehicleType } from '@/data/types'

/** Ícone do `IconBase` para cada tipo de veículo. */
export const VEHICLE_ICON: Record<VehicleType, string> = {
  carro: 'car',
  moto: 'motorcycle',
  caminhonete: 'truck',
  pcd: 'accessible',
}

export const VEHICLE_TYPES: VehicleType[] = ['carro', 'moto', 'caminhonete', 'pcd']

export const SPOT_STATES: SpotState[] = ['livre', 'ocupada', 'reservada', 'mensalista', 'bloqueada']

/** Cor de cada estado de vaga — o mapa e as legendas leem daqui. */
export const SPOT_STATE_STYLE: Record<SpotState, { chip: string; dot: string; badge: string }> = {
  livre: {
    chip: 'border-success-200 bg-success-50 text-success-700 hover:border-success-400 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-500',
    dot: 'bg-success-500',
    badge: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
  },
  ocupada: {
    chip: 'border-brand-300 bg-brand-500 text-white hover:border-brand-600 dark:border-brand-500/60',
    dot: 'bg-brand-500',
    badge: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
  },
  reservada: {
    chip: 'border-warning-200 bg-warning-50 text-warning-700 hover:border-warning-400 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-500',
    dot: 'bg-warning-500',
    badge: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
  },
  mensalista: {
    chip: 'border-blue-light-200 bg-blue-light-50 text-blue-light-700 hover:border-blue-light-500 dark:border-blue-light-500/30 dark:bg-blue-light-500/10 dark:text-blue-light-500',
    dot: 'bg-blue-light-500',
    badge: 'bg-blue-light-50 text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500',
  },
  bloqueada: {
    chip: 'border-gray-300 bg-gray-100 text-gray-500 hover:border-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400',
    dot: 'bg-gray-400',
    badge: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  },
}

/** Ícone de cada forma de pagamento. */
export const METHOD_ICON: Record<PayMethod, string> = {
  dinheiro: 'banknote',
  pix: 'pix',
  debito: 'credit-card',
  credito: 'credit-card',
  mensalista: 'ticket',
}

/** Andar legível: -2 => "2º subsolo", 0 => "Térreo", 2 => "2º andar". */
export function floorKey(floor: number): { key: string; params: { n: number } } {
  if (floor === 0) return { key: 'ground', params: { n: 0 } }
  if (floor < 0) return { key: 'basement', params: { n: Math.abs(floor) } }
  return { key: 'upper', params: { n: floor } }
}

/**
 * Notas semeadas chegam como `#chave` e são traduzidas; o que o operador
 * digita fica como está.
 */
export function noteToken(note: string): string | null {
  return note.startsWith('#') ? note.slice(1) : null
}
