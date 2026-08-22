// =========================================================================
// Domínio do Vaga Livre — estacionamento
// =========================================================================

export type SpotState = 'livre' | 'ocupada' | 'reservada' | 'mensalista' | 'bloqueada'
export type VehicleType = 'carro' | 'moto' | 'caminhonete' | 'pcd'
export type PayMethod = 'dinheiro' | 'pix' | 'debito' | 'credito' | 'mensalista'
export type SubscriberPlan = 'mensal' | 'trimestral' | 'vaga-fixa'
export type CashKind = 'entrada' | 'sangria' | 'ajuste'

/** Setor de uma unidade — um bloco de vagas num andar. */
export interface Sector {
  id: number
  name: string
  floor: number
  spotCount: number
}

/** Unidade (o estacionamento físico). */
export interface Lot {
  id: number
  slug: string
  name: string
  address: string
  city: string
  openTime: string
  closeTime: string
  phone: string
  /** Seeds determinísticos das fotos da unidade. */
  seeds: string[]
  sectors: Sector[]
}

/** Vaga individual. `state` guarda só a reserva/bloqueio manual — a ocupação
 *  real vem sempre dos tickets abertos (ver `query.ts`). */
export interface Spot {
  id: number
  lotId: number
  sectorId: number
  code: string
  type: VehicleType
  state: SpotState
  subscriberId: number | null
}

/** Ticket de permanência. `exitAt === null` => veículo dentro do pátio. */
export interface Ticket {
  id: number
  lotId: number
  spotId: number
  plate: string
  type: VehicleType
  entryAt: string
  exitAt: string | null
  amount: number | null
  method: PayMethod | null
  subscriberId: number | null
  note: string
}

/** Tarifa por tipo de veículo dentro de uma unidade. */
export interface Rate {
  id: number
  lotId: number
  type: VehicleType
  /** Minutos cobertos pela primeira faixa. */
  firstPeriodMin: number
  firstPrice: number
  /** Minutos de cada faixa adicional. */
  extraPeriodMin: number
  extraPrice: number
  /** Dentro da tolerância o veículo sai sem pagar. */
  toleranceMin: number
  /** Teto por período de 24h. */
  dailyMax: number
  /** Acréscimo fixo se a permanência cruzou a madrugada. */
  nightExtra: number
}

/** Mensalista. */
export interface Subscriber {
  id: number
  /** Unidade em que o mensalista tem direito a vaga. */
  lotId: number
  name: string
  document: string
  phone: string
  plate: string
  type: VehicleType
  plan: SubscriberPlan
  /** Vaga fixa reservada, quando o plano prevê. */
  spotId: number | null
  price: number
  dueDay: number
  since: string
  active: boolean
  /** Competências já quitadas, no formato `YYYY-MM`. */
  paidMonths: string[]
}

/** Movimento de caixa do dia. */
export interface CashMove {
  id: number
  lotId: number
  at: string
  kind: CashKind
  amount: number
  method: PayMethod
  ticketId: number | null
  note: string
}

// ---- Tipos derivados (nunca persistidos) --------------------------------

/** Ocupação calculada de uma unidade ou setor. */
export interface Occupancy {
  total: number
  occupied: number
  free: number
  blocked: number
  /** 0–100, arredondado. */
  percent: number
}

/** Uma linha da memória de cálculo mostrada na tela de saída. */
export interface ChargeLine {
  /** Chave i18n em `charge.*`. */
  key: string
  /** Valores interpolados na chave. */
  params?: Record<string, string | number>
  amount: number
}

/** Resultado completo do cálculo da saída. */
export interface ChargeResult {
  minutes: number
  lines: ChargeLine[]
  /** Total antes do teto da diária. */
  subtotal: number
  total: number
  /** Grátis por estar dentro da tolerância. */
  withinTolerance: boolean
  /** Grátis por ser mensalista. */
  subscriber: boolean
  /** Teto da diária aplicado. */
  cappedByDaily: boolean
  days: number
  nights: number
}

/** Ponto de uma série do gráfico. */
export interface SeriesPoint {
  label: string
  value: number
}

/** Fechamento de caixa por forma de pagamento. */
export interface CashSummaryRow {
  method: PayMethod
  count: number
  amount: number
}

export interface CashSummary {
  rows: CashSummaryRow[]
  received: number
  withdrawals: number
  adjustments: number
  balance: number
  ticketsPaid: number
  subscriberExits: number
}
