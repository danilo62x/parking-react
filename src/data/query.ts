import type {
  CashMove,
  CashSummary,
  CashSummaryRow,
  ChargeLine,
  ChargeResult,
  Lot,
  Occupancy,
  PayMethod,
  Rate,
  Sector,
  SeriesPoint,
  Spot,
  SpotState,
  Subscriber,
  Ticket,
  VehicleType,
} from './types'

// =========================================================================
// Lookups
// =========================================================================

export function lotById(list: Lot[], id: number): Lot | undefined {
  return list.find((l) => l.id === id)
}
export function lotBySlug(list: Lot[], slug: string): Lot | undefined {
  return list.find((l) => l.slug === slug)
}
export function spotById(list: Spot[], id: number): Spot | undefined {
  return list.find((s) => s.id === id)
}
export function subscriberById(list: Subscriber[], id: number): Subscriber | undefined {
  return list.find((s) => s.id === id)
}
export function ticketById(list: Ticket[], id: number): Ticket | undefined {
  return list.find((t) => t.id === id)
}
export function sectorOf(lot: Lot | undefined, sectorId: number): Sector | undefined {
  return lot?.sectors.find((s) => s.id === sectorId)
}

/** Tarifa da unidade para o tipo de veículo (cai para a primeira da unidade). */
export function rateFor(rates: Rate[], lotId: number, type: VehicleType): Rate | undefined {
  return rates.find((r) => r.lotId === lotId && r.type === type) ?? rates.find((r) => r.lotId === lotId)
}

// =========================================================================
// Placas
// =========================================================================

/** Deixa só letras e números, em maiúsculas. */
export function normalizePlate(value: string): string {
  return value
    .toUpperCase()
    .normalize('NFD')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 7)
}

const PLATE_OLD = /^[A-Z]{3}[0-9]{4}$/
const PLATE_MERCOSUL = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/

/** Aceita os dois formatos brasileiros: ABC1234 e ABC1D23. */
export function isValidPlate(value: string): boolean {
  const p = normalizePlate(value)
  return PLATE_OLD.test(p) || PLATE_MERCOSUL.test(p)
}

/** Exibição amigável: ABC-1234 no formato antigo, ABC1D23 no Mercosul. */
export function formatPlate(value: string): string {
  const p = normalizePlate(value)
  if (PLATE_OLD.test(p)) return `${p.slice(0, 3)}-${p.slice(3)}`
  return p
}

// =========================================================================
// Tickets
// =========================================================================

export function openTickets(list: Ticket[], lotId?: number): Ticket[] {
  return list.filter((t) => t.exitAt === null && (lotId === undefined || t.lotId === lotId))
}

export function closedTickets(list: Ticket[], lotId?: number): Ticket[] {
  return list.filter((t) => t.exitAt !== null && (lotId === undefined || t.lotId === lotId))
}

/** Ticket aberto ocupando a vaga, se houver. */
export function ticketOnSpot(list: Ticket[], spotId: number): Ticket | undefined {
  return list.find((t) => t.exitAt === null && t.spotId === spotId)
}

/** Ticket aberto da placa — usado para recusar entrada duplicada. */
export function ticketByPlate(list: Ticket[], plate: string, lotId?: number): Ticket | undefined {
  const p = normalizePlate(plate)
  return list.find(
    (t) => t.exitAt === null && normalizePlate(t.plate) === p && (lotId === undefined || t.lotId === lotId)
  )
}

/** Minutos de permanência (arredondados para cima). */
export function stayMinutes(entryAt: string, exitAt?: string | null, now = Date.now()): number {
  const start = new Date(entryAt).getTime()
  const end = exitAt ? new Date(exitAt).getTime() : now
  return Math.max(0, Math.ceil((end - start) / 60000))
}

/** "2h 14min" — sempre derivado de entryAt→exitAt, nunca gravado. */
export function formatStay(minutes: number): string {
  const d = Math.floor(minutes / 1440)
  const h = Math.floor((minutes % 1440) / 60)
  const m = minutes % 60
  const parts: string[] = []
  if (d > 0) parts.push(`${d}d`)
  if (h > 0 || d > 0) parts.push(`${h}h`)
  parts.push(`${m}min`)
  return parts.join(' ')
}

// =========================================================================
// Estado das vagas e ocupação (sempre derivados)
// =========================================================================

/** Estado real da vaga: o bloqueio manual manda, depois o ticket aberto. */
export function effectiveState(spot: Spot, tickets: Ticket[]): SpotState {
  if (spot.state === 'bloqueada') return 'bloqueada'
  if (ticketOnSpot(tickets, spot.id)) return 'ocupada'
  if (spot.state === 'mensalista') return 'mensalista'
  if (spot.state === 'reservada') return 'reservada'
  return 'livre'
}

/**
 * Ocupação de um conjunto de vagas. Nunca lê um campo gravado: conta os
 * tickets abertos. O mapa e o KPI chamam esta mesma função.
 */
export function occupancyOf(spots: Spot[], tickets: Ticket[]): Occupancy {
  let occupied = 0
  let free = 0
  let blocked = 0
  for (const spot of spots) {
    const state = effectiveState(spot, tickets)
    if (state === 'ocupada') occupied++
    else if (state === 'livre') free++
    else blocked++
  }
  const total = spots.length
  return { total, occupied, free, blocked, percent: total ? Math.round((occupied / total) * 100) : 0 }
}

export function spotsOfLot(spots: Spot[], lotId: number): Spot[] {
  return spots.filter((s) => s.lotId === lotId)
}

export function spotsOfSector(spots: Spot[], sectorId: number): Spot[] {
  return spots.filter((s) => s.sectorId === sectorId)
}

export function occupancyOfLot(spots: Spot[], tickets: Ticket[], lotId: number): Occupancy {
  return occupancyOf(spotsOfLot(spots, lotId), tickets)
}

export function occupancyOfSector(spots: Spot[], tickets: Ticket[], sectorId: number): Occupancy {
  return occupancyOf(spotsOfSector(spots, sectorId), tickets)
}

/** Vagas livres por tipo de veículo — vitrine do site público. */
export function freeByType(spots: Spot[], tickets: Ticket[], lotId: number): Record<VehicleType, number> {
  const out: Record<VehicleType, number> = { carro: 0, moto: 0, caminhonete: 0, pcd: 0 }
  for (const spot of spotsOfLot(spots, lotId)) {
    if (effectiveState(spot, tickets) === 'livre') out[spot.type]++
  }
  return out
}

/** Total de vagas por tipo, livres ou não. */
export function countByType(spots: Spot[], lotId: number): Record<VehicleType, number> {
  const out: Record<VehicleType, number> = { carro: 0, moto: 0, caminhonete: 0, pcd: 0 }
  for (const spot of spotsOfLot(spots, lotId)) out[spot.type]++
  return out
}

/** Ordem de preferência de vaga por tipo de veículo. */
export const SPOT_COMPAT: Record<VehicleType, VehicleType[]> = {
  carro: ['carro', 'caminhonete'],
  moto: ['moto'],
  caminhonete: ['caminhonete'],
  pcd: ['pcd', 'carro'],
}

/** Ordena por andar (mais perto da rua primeiro) e depois pelo código. */
function nearest(a: Spot, b: Spot, lot?: Lot): number {
  const fa = sectorOf(lot, a.sectorId)?.floor ?? 0
  const fb = sectorOf(lot, b.sectorId)?.floor ?? 0
  if (fa !== fb) return Math.abs(fa) - Math.abs(fb)
  return a.code.localeCompare(b.code)
}

/**
 * Sugere a vaga livre mais próxima compatível com o tipo do veículo.
 * Devolve `null` quando não há vaga — a tela recusa a entrada nesse caso.
 */
export function suggestSpot(
  spots: Spot[],
  tickets: Ticket[],
  lotId: number,
  type: VehicleType,
  lot?: Lot
): Spot | null {
  const free = spotsOfLot(spots, lotId).filter((s) => effectiveState(s, tickets) === 'livre')
  for (const wanted of SPOT_COMPAT[type]) {
    const candidates = free.filter((s) => s.type === wanted).sort((a, b) => nearest(a, b, lot))
    if (candidates.length) return candidates[0]
  }
  return null
}

// =========================================================================
// Cálculo do valor da saída
// =========================================================================

/** Quantas madrugadas (23h→6h) a permanência atravessou. */
export function countNights(entry: Date, exit: Date): number {
  let nights = 0
  const cursor = new Date(entry)
  cursor.setHours(0, 0, 0, 0)
  cursor.setDate(cursor.getDate() - 1)
  for (let guard = 0; guard < 120 && cursor.getTime() < exit.getTime(); guard++) {
    const start = new Date(cursor)
    start.setHours(23, 0, 0, 0)
    const end = new Date(cursor)
    end.setDate(end.getDate() + 1)
    end.setHours(6, 0, 0, 0)
    if (entry.getTime() < end.getTime() && exit.getTime() > start.getTime()) nights++
    cursor.setDate(cursor.getDate() + 1)
  }
  return nights
}

const round2 = (v: number) => Math.round(v * 100) / 100

export interface ChargeInput {
  rate: Rate | undefined
  entryAt: string
  exitAt?: string | null
  /** Mensalista não paga na saída. */
  isSubscriber?: boolean
  /** Injetável para o cálculo ficar determinístico nos dados de exemplo. */
  now?: number
}

/**
 * O valor da saída, calculado de verdade: primeira faixa, faixas adicionais,
 * tolerância, teto da diária e adicional noturno. Devolve também a memória
 * do cálculo (uma linha por parcela) para a tela mostrar.
 */
export function computeCharge({ rate, entryAt, exitAt, isSubscriber = false, now }: ChargeInput): ChargeResult {
  const entry = new Date(entryAt)
  const exit = exitAt ? new Date(exitAt) : new Date(now ?? Date.now())
  const minutes = Math.max(0, Math.ceil((exit.getTime() - entry.getTime()) / 60000))

  const empty: ChargeResult = {
    minutes,
    lines: [],
    subtotal: 0,
    total: 0,
    withinTolerance: false,
    subscriber: false,
    cappedByDaily: false,
    days: 0,
    nights: 0,
  }

  if (!rate) return empty

  if (isSubscriber) {
    return { ...empty, subscriber: true, lines: [{ key: 'subscriberFree', amount: 0 }] }
  }

  if (minutes <= rate.toleranceMin) {
    return {
      ...empty,
      withinTolerance: true,
      lines: [{ key: 'tolerance', params: { min: rate.toleranceMin }, amount: 0 }],
    }
  }

  const lines: ChargeLine[] = []
  const days = Math.floor(minutes / 1440)
  const rest = minutes % 1440

  if (days > 0) {
    lines.push({
      key: 'dailyLine',
      params: { count: days, price: rate.dailyMax },
      amount: round2(days * rate.dailyMax),
    })
  }

  let partial = 0
  let cappedByDaily = false
  if (rest > 0) {
    lines.push({
      key: 'firstLine',
      params: { min: rate.firstPeriodMin, price: rate.firstPrice },
      amount: rate.firstPrice,
    })
    partial = rate.firstPrice

    const billable = rest - rate.firstPeriodMin
    const extras = billable > 0 ? Math.ceil(billable / rate.extraPeriodMin) : 0
    if (extras > 0) {
      const extraAmount = round2(extras * rate.extraPrice)
      lines.push({
        key: 'extraLine',
        params: { count: extras, min: rate.extraPeriodMin, price: rate.extraPrice },
        amount: extraAmount,
      })
      partial = round2(partial + extraAmount)
    }

    if (partial > rate.dailyMax) {
      cappedByDaily = true
      lines.push({ key: 'dailyCap', params: { price: rate.dailyMax }, amount: round2(rate.dailyMax - partial) })
      partial = rate.dailyMax
    }
  }

  const nights = rate.nightExtra > 0 ? countNights(entry, exit) : 0
  if (nights > 0) {
    lines.push({
      key: 'nightLine',
      params: { count: nights, price: rate.nightExtra },
      amount: round2(nights * rate.nightExtra),
    })
  }

  const subtotal = round2(lines.filter((l) => l.key !== 'dailyCap').reduce((sum, l) => sum + l.amount, 0))
  const total = round2(lines.reduce((sum, l) => sum + l.amount, 0))

  return { minutes, lines, subtotal, total, withinTolerance: false, subscriber: false, cappedByDaily, days, nights }
}

// =========================================================================
// Mensalistas
// =========================================================================

export type SubscriberStatus = 'em-dia' | 'a-vencer' | 'vencido' | 'inativo'

/** Competência corrente no formato YYYY-MM. */
export function monthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function subscriberStatus(sub: Subscriber, today: Date = new Date()): SubscriberStatus {
  if (!sub.active) return 'inativo'
  if (sub.paidMonths.includes(monthKey(today))) return 'em-dia'
  return today.getDate() > sub.dueDay ? 'vencido' : 'a-vencer'
}

/** Mensalistas com a competência do mês em aberto. */
export function pendingSubscribers(list: Subscriber[], today: Date = new Date()): Subscriber[] {
  return list.filter((s) => {
    const status = subscriberStatus(s, today)
    return status === 'vencido' || status === 'a-vencer'
  })
}

export function subscriberByPlate(list: Subscriber[], plate: string): Subscriber | undefined {
  const p = normalizePlate(plate)
  return list.find((s) => normalizePlate(s.plate) === p && s.active)
}

// =========================================================================
// Caixa
// =========================================================================

export function isSameDay(iso: string, day: Date = new Date()): boolean {
  const d = new Date(iso)
  return d.getFullYear() === day.getFullYear() && d.getMonth() === day.getMonth() && d.getDate() === day.getDate()
}

export function movesOfDay(list: CashMove[], lotId?: number, day: Date = new Date()): CashMove[] {
  return list
    .filter((m) => (lotId === undefined || m.lotId === lotId) && isSameDay(m.at, day))
    .sort((a, b) => b.at.localeCompare(a.at))
}

export const PAY_METHODS: PayMethod[] = ['dinheiro', 'pix', 'debito', 'credito', 'mensalista']
export const CASH_METHODS: PayMethod[] = ['dinheiro', 'pix', 'debito', 'credito']

/**
 * Fechamento do caixa: soma por forma de pagamento + sangrias + ajustes = saldo.
 * Sangrias entram já com o valor negativo, então a conta fecha somando tudo.
 */
export function cashSummary(moves: CashMove[], tickets: Ticket[] = [], day: Date = new Date()): CashSummary {
  const rows: CashSummaryRow[] = CASH_METHODS.map((method) => {
    const rowMoves = moves.filter((m) => m.kind === 'entrada' && m.method === method)
    return { method, count: rowMoves.length, amount: round2(rowMoves.reduce((s, m) => s + m.amount, 0)) }
  })
  const received = round2(rows.reduce((s, r) => s + r.amount, 0))
  const withdrawals = round2(moves.filter((m) => m.kind === 'sangria').reduce((s, m) => s + m.amount, 0))
  const adjustments = round2(moves.filter((m) => m.kind === 'ajuste').reduce((s, m) => s + m.amount, 0))
  const subscriberExits = tickets.filter((t) => t.exitAt && isSameDay(t.exitAt, day) && t.method === 'mensalista').length
  return {
    rows,
    received,
    withdrawals,
    adjustments,
    balance: round2(received + withdrawals + adjustments),
    ticketsPaid: moves.filter((m) => m.kind === 'entrada' && m.ticketId !== null).length,
    subscriberExits,
  }
}

/** Receita do dia — mensalista sai com zero e não entra como dinheiro novo. */
export function revenueOfDay(tickets: Ticket[], lotId?: number, day: Date = new Date()): number {
  return round2(
    tickets
      .filter(
        (t) =>
          t.exitAt !== null &&
          isSameDay(t.exitAt, day) &&
          t.method !== 'mensalista' &&
          (lotId === undefined || t.lotId === lotId)
      )
      .reduce((s, t) => s + (t.amount ?? 0), 0)
  )
}

// =========================================================================
// Séries e indicadores
// =========================================================================

/** Entradas de hoje. */
export function entriesOfDay(tickets: Ticket[], lotId?: number, day: Date = new Date()): Ticket[] {
  return tickets.filter((t) => isSameDay(t.entryAt, day) && (lotId === undefined || t.lotId === lotId))
}

/** Saídas de hoje, da mais recente para a mais antiga. */
export function exitsOfDay(tickets: Ticket[], lotId?: number, day: Date = new Date()): Ticket[] {
  return tickets
    .filter((t) => t.exitAt !== null && isSameDay(t.exitAt, day) && (lotId === undefined || t.lotId === lotId))
    .sort((a, b) => (b.exitAt ?? '').localeCompare(a.exitAt ?? ''))
}

/** Tempo médio de permanência dos tickets encerrados (em minutos). */
export function averageStay(tickets: Ticket[], lotId?: number): number {
  const rows = tickets.filter((t) => t.exitAt !== null && (lotId === undefined || t.lotId === lotId))
  if (!rows.length) return 0
  const total = rows.reduce((s, t) => s + stayMinutes(t.entryAt, t.exitAt), 0)
  return Math.round(total / rows.length)
}

/**
 * Ocupação hora a hora do dia: quantos veículos estavam dentro em cada hora
 * cheia — reconstruído dos tickets, não de um contador gravado.
 */
export function occupancyByHour(tickets: Ticket[], lotId?: number, day: Date = new Date()): SeriesPoint[] {
  const out: SeriesPoint[] = []
  const now = Date.now()
  for (let hour = 0; hour < 24; hour++) {
    const mark = new Date(day)
    mark.setHours(hour, 0, 0, 0)
    const ts = mark.getTime()
    if (ts > now) {
      out.push({ label: `${String(hour).padStart(2, '0')}h`, value: 0 })
      continue
    }
    const value = tickets.filter((t) => {
      if (lotId !== undefined && t.lotId !== lotId) return false
      const entry = new Date(t.entryAt).getTime()
      const exit = t.exitAt ? new Date(t.exitAt).getTime() : now
      return entry <= ts && exit >= ts
    }).length
    out.push({ label: `${String(hour).padStart(2, '0')}h`, value })
  }
  return out
}

/** Receita por dia nos últimos `days` dias. */
export function revenueSeries(tickets: Ticket[], lotId?: number, days = 14): SeriesPoint[] {
  const out: SeriesPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date()
    day.setHours(0, 0, 0, 0)
    day.setDate(day.getDate() - i)
    out.push({
      label: `${String(day.getDate()).padStart(2, '0')}/${String(day.getMonth() + 1).padStart(2, '0')}`,
      value: revenueOfDay(tickets, lotId, day),
    })
  }
  return out
}

/** Distribuição dos tickets encerrados por forma de pagamento. */
export function methodBreakdown(tickets: Ticket[], lotId?: number): { method: PayMethod; value: number }[] {
  return PAY_METHODS.map((method) => ({
    method,
    value: tickets.filter(
      (t) => t.exitAt !== null && t.method === method && (lotId === undefined || t.lotId === lotId)
    ).length,
  })).filter((p) => p.value > 0)
}
