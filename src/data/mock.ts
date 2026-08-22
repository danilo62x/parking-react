import type { CashMove, Lot, PayMethod, Rate, Spot, Subscriber, SubscriberPlan, Ticket, VehicleType } from './types'
import { computeCharge, rateFor } from './query'

// =========================================================================
// Imagens — conjuntos Unsplash curados (IDs já verificados no monorepo).
// Fotos de unidade saem de `city`, avatares de `people`. Sem serviços de placeholder.
// =========================================================================

const IMG: Record<string, string[]> = {
  city: ['1477959858617-67f85cf4f1df', '1496568816309-51d7c20e3b21', '1480714378408-67cf0d13bc1b'],
  people: [
    '1500648767791-00dcc994a43e',
    '1494790108377-be9c29b29330',
    '1507003211169-0a1dd7228f2d',
    '1438761681033-6461ffad8d80',
    '1633332755192-727a05c4013d',
    '1573496359142-b8d87734a5a2',
  ],
}

function imgHash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

function imgCategory(seed: string): string {
  const s = seed.toLowerCase()
  if (/avatar|client|cliente|member|people|person|profile|staff|team|testi|user/.test(s)) return 'people'
  return 'city'
}

function unsplash(id: string, w: number, h: number): string {
  return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`
}

/** URL determinística por seed — fotos das unidades e avatares. */
export function pkImage(seed: string, w = 960, h = 640): string {
  const ids = IMG[imgCategory(seed)]
  return unsplash(ids[imgHash('pk-' + seed) % ids.length], w, h)
}

/** Avatar determinístico por seed. */
export function avatarUrl(seed: string, size = 120): string {
  return unsplash(IMG.people[imgHash('pk-av-' + seed) % IMG.people.length], size, size)
}

// =========================================================================
// PRNG determinístico — os dados de exemplo nascem iguais em toda execução.
// =========================================================================

function mulberry32(seed: number) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rnd = mulberry32(20260821)
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1))
const pick = <T,>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)]
const round2 = (v: number) => Math.round(v * 100) / 100

// =========================================================================
// Datas — sempre relativas a hoje para a demonstração nunca envelhecer.
// =========================================================================

const NOW = new Date()
const MIDNIGHT = new Date(NOW)
MIDNIGHT.setHours(0, 0, 0, 0)

function minutesAgo(mins: number): string {
  return new Date(NOW.getTime() - mins * 60000).toISOString()
}

function daysAgoAt(days: number, hour: number, minute = 0): string {
  const d = new Date(NOW)
  d.setDate(d.getDate() - days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

function monthKeyOf(offset: number): string {
  const d = new Date(NOW.getFullYear(), NOW.getMonth() - offset, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// =========================================================================
// Unidades e setores
// =========================================================================

export const LOTS: Lot[] = [
  {
    id: 1,
    slug: 'centro',
    name: 'Vaga Livre Centro',
    address: 'Rua Barão de Itapetininga, 412',
    city: 'São Paulo, SP',
    openTime: '06:00',
    closeTime: '23:00',
    phone: '(11) 4002-8922',
    seeds: ['centro-fachada', 'centro-rampa', 'centro-cobertura', 'centro-entrada'],
    sectors: [
      { id: 1, name: 'A', floor: 0, spotCount: 18 },
      { id: 2, name: 'B', floor: 1, spotCount: 16 },
      { id: 3, name: 'C', floor: 2, spotCount: 14 },
    ],
  },
  {
    id: 2,
    slug: 'shopping-norte',
    name: 'Vaga Livre Shopping Norte',
    address: 'Av. Cruzeiro do Sul, 1980',
    city: 'São Paulo, SP',
    openTime: '08:00',
    closeTime: '00:00',
    phone: '(11) 4002-8923',
    seeds: ['norte-subsolo', 'norte-acesso', 'norte-praca', 'norte-rampa'],
    sectors: [
      { id: 4, name: 'G1', floor: -1, spotCount: 20 },
      { id: 5, name: 'G2', floor: -2, spotCount: 18 },
    ],
  },
  {
    id: 3,
    slug: 'aeroporto',
    name: 'Vaga Livre Aeroporto',
    address: 'Rod. Hélio Smidt, km 3 — Pátio Leste',
    city: 'Guarulhos, SP',
    openTime: '00:00',
    closeTime: '23:59',
    phone: '(11) 4002-8924',
    seeds: ['aeroporto-patio', 'aeroporto-portaria', 'aeroporto-cobertura', 'aeroporto-lateral'],
    sectors: [
      { id: 6, name: 'P1', floor: 0, spotCount: 20 },
      { id: 7, name: 'P2', floor: 0, spotCount: 14 },
    ],
  },
]

// =========================================================================
// Vagas — 120 no total, distribuídas nos setores
// =========================================================================

function spotTypeFor(index: number): VehicleType {
  if (index % 10 === 9) return 'pcd'
  if (index % 5 === 1) return 'moto'
  if (index % 7 === 3) return 'caminhonete'
  return 'carro'
}

function buildSpots(): Spot[] {
  const rows: Spot[] = []
  let id = 1
  for (const lot of LOTS) {
    for (const sector of lot.sectors) {
      for (let i = 0; i < sector.spotCount; i++) {
        rows.push({
          id: id++,
          lotId: lot.id,
          sectorId: sector.id,
          code: `${sector.name}-${String(i + 1).padStart(2, '0')}`,
          type: spotTypeFor(i),
          state: 'livre',
          subscriberId: null,
        })
      }
    }
  }
  // Manutenção e reservas pontuais — o resto nasce livre e a ocupação real
  // vem sempre dos tickets abertos.
  for (const spot of rows) {
    if (spot.id % 37 === 0) spot.state = 'bloqueada'
    else if (spot.id % 41 === 5) spot.state = 'reservada'
  }
  return rows
}

export const SPOTS: Spot[] = buildSpots()

// =========================================================================
// Tarifas — por unidade e tipo de veículo
// =========================================================================

interface RateSeed {
  lotId: number
  type: VehicleType
  firstPeriodMin: number
  firstPrice: number
  extraPeriodMin: number
  extraPrice: number
  toleranceMin: number
  dailyMax: number
  nightExtra: number
}

const RATE_SEEDS: RateSeed[] = [
  // Centro — giro rápido, tolerância curta
  { lotId: 1, type: 'carro', firstPeriodMin: 60, firstPrice: 12, extraPeriodMin: 30, extraPrice: 6, toleranceMin: 15, dailyMax: 55, nightExtra: 10 },
  { lotId: 1, type: 'moto', firstPeriodMin: 60, firstPrice: 7, extraPeriodMin: 30, extraPrice: 3.5, toleranceMin: 15, dailyMax: 30, nightExtra: 6 },
  { lotId: 1, type: 'caminhonete', firstPeriodMin: 60, firstPrice: 16, extraPeriodMin: 30, extraPrice: 8, toleranceMin: 15, dailyMax: 72, nightExtra: 12 },
  { lotId: 1, type: 'pcd', firstPeriodMin: 60, firstPrice: 12, extraPeriodMin: 30, extraPrice: 6, toleranceMin: 20, dailyMax: 55, nightExtra: 10 },
  // Shopping Norte — meia hora de cortesia e sem adicional noturno
  { lotId: 2, type: 'carro', firstPeriodMin: 120, firstPrice: 10, extraPeriodMin: 60, extraPrice: 5, toleranceMin: 30, dailyMax: 40, nightExtra: 0 },
  { lotId: 2, type: 'moto', firstPeriodMin: 120, firstPrice: 6, extraPeriodMin: 60, extraPrice: 3, toleranceMin: 30, dailyMax: 24, nightExtra: 0 },
  { lotId: 2, type: 'caminhonete', firstPeriodMin: 120, firstPrice: 13, extraPeriodMin: 60, extraPrice: 6.5, toleranceMin: 30, dailyMax: 52, nightExtra: 0 },
  { lotId: 2, type: 'pcd', firstPeriodMin: 120, firstPrice: 10, extraPeriodMin: 60, extraPrice: 5, toleranceMin: 40, dailyMax: 40, nightExtra: 0 },
  // Aeroporto — pernoite comum, diária cheia
  { lotId: 3, type: 'carro', firstPeriodMin: 60, firstPrice: 14, extraPeriodMin: 60, extraPrice: 9, toleranceMin: 20, dailyMax: 68, nightExtra: 15 },
  { lotId: 3, type: 'moto', firstPeriodMin: 60, firstPrice: 8, extraPeriodMin: 60, extraPrice: 5, toleranceMin: 20, dailyMax: 38, nightExtra: 8 },
  { lotId: 3, type: 'caminhonete', firstPeriodMin: 60, firstPrice: 18, extraPeriodMin: 60, extraPrice: 11, toleranceMin: 20, dailyMax: 86, nightExtra: 18 },
  { lotId: 3, type: 'pcd', firstPeriodMin: 60, firstPrice: 14, extraPeriodMin: 60, extraPrice: 9, toleranceMin: 25, dailyMax: 68, nightExtra: 15 },
]

export const RATES: Rate[] = RATE_SEEDS.map((seed, i) => ({ id: i + 1, ...seed }))

// =========================================================================
// Placas
// =========================================================================

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const usedPlates = new Set<string>()

function makePlate(): string {
  for (let guard = 0; guard < 500; guard++) {
    const l = () => LETTERS[Math.floor(rnd() * 26)]
    const d = () => String(Math.floor(rnd() * 10))
    // Os dois formatos brasileiros convivem no pátio.
    const plate = rnd() < 0.55 ? `${l()}${l()}${l()}${d()}${l()}${d()}${d()}` : `${l()}${l()}${l()}${d()}${d()}${d()}${d()}`
    if (!usedPlates.has(plate)) {
      usedPlates.add(plate)
      return plate
    }
  }
  return 'AAA0A00'
}

// =========================================================================
// Mensalistas — 24
// =========================================================================

interface SubSeed {
  name: string
  type: VehicleType
  plan: SubscriberPlan
  lotId: number
  dueDay: number
  paid: boolean
  active?: boolean
}

const BASE_PRICE: Record<VehicleType, number> = { carro: 340, moto: 190, caminhonete: 410, pcd: 340 }

function planPrice(type: VehicleType, plan: SubscriberPlan): number {
  const base = BASE_PRICE[type]
  if (plan === 'trimestral') return round2(base * 0.9)
  if (plan === 'vaga-fixa') return base + 140
  return base
}

const SUB_SEEDS: SubSeed[] = [
  { name: 'Adriana Bulhões', type: 'carro', plan: 'vaga-fixa', lotId: 1, dueDay: 5, paid: true },
  { name: 'Bruno Tavares', type: 'moto', plan: 'mensal', lotId: 1, dueDay: 5, paid: true },
  { name: 'Camila Rezende', type: 'carro', plan: 'trimestral', lotId: 1, dueDay: 10, paid: true },
  { name: 'Diego Bastos', type: 'caminhonete', plan: 'vaga-fixa', lotId: 1, dueDay: 10, paid: false },
  { name: 'Eliane Portugal', type: 'carro', plan: 'mensal', lotId: 1, dueDay: 15, paid: true },
  { name: 'Fábio Mourão', type: 'moto', plan: 'mensal', lotId: 1, dueDay: 15, paid: false },
  { name: 'Gisele Andrade', type: 'pcd', plan: 'vaga-fixa', lotId: 1, dueDay: 20, paid: true },
  { name: 'Heitor Camargo', type: 'carro', plan: 'trimestral', lotId: 1, dueDay: 20, paid: true },
  { name: 'Isabela Moraes', type: 'carro', plan: 'mensal', lotId: 2, dueDay: 5, paid: true },
  { name: 'João Vicente Sá', type: 'carro', plan: 'vaga-fixa', lotId: 2, dueDay: 5, paid: true },
  { name: 'Karina Prado', type: 'moto', plan: 'mensal', lotId: 2, dueDay: 10, paid: false },
  { name: 'Lucas Vilela', type: 'caminhonete', plan: 'mensal', lotId: 2, dueDay: 10, paid: true },
  { name: 'Marcela Duarte', type: 'carro', plan: 'trimestral', lotId: 2, dueDay: 15, paid: true },
  { name: 'Nelson Kubota', type: 'carro', plan: 'mensal', lotId: 2, dueDay: 15, paid: false },
  { name: 'Olívia Barreto', type: 'moto', plan: 'trimestral', lotId: 2, dueDay: 20, paid: true },
  { name: 'Paulo Sérgio Lima', type: 'carro', plan: 'mensal', lotId: 2, dueDay: 25, paid: true, active: false },
  { name: 'Queila Fontes', type: 'carro', plan: 'vaga-fixa', lotId: 3, dueDay: 5, paid: true },
  { name: 'Rodrigo Peçanha', type: 'caminhonete', plan: 'trimestral', lotId: 3, dueDay: 5, paid: true },
  { name: 'Sabrina Toledo', type: 'carro', plan: 'mensal', lotId: 3, dueDay: 10, paid: false },
  { name: 'Thiago Mendonça', type: 'carro', plan: 'mensal', lotId: 3, dueDay: 15, paid: true },
  { name: 'Ulisses Barroso', type: 'moto', plan: 'mensal', lotId: 3, dueDay: 15, paid: true },
  { name: 'Vanessa Girão', type: 'pcd', plan: 'vaga-fixa', lotId: 3, dueDay: 20, paid: true },
  { name: 'Wagner Estrela', type: 'carro', plan: 'trimestral', lotId: 3, dueDay: 20, paid: false },
  { name: 'Yara Cordeiro', type: 'carro', plan: 'mensal', lotId: 3, dueDay: 25, paid: true, active: false },
]

function buildSubscribers(): Subscriber[] {
  const paidHistory = [monthKeyOf(3), monthKeyOf(2), monthKeyOf(1)]
  return SUB_SEEDS.map((seed, i) => {
    const active = seed.active !== false
    let spotId: number | null = null
    if (seed.plan === 'vaga-fixa' && active) {
      // Vaga fixa: reserva uma vaga compatível na unidade do mensalista.
      const candidate = SPOTS.find(
        (s) => s.lotId === seed.lotId && s.type === seed.type && s.state === 'livre' && s.subscriberId === null
      )
      if (candidate) {
        candidate.state = 'mensalista'
        candidate.subscriberId = i + 1
        spotId = candidate.id
      }
    }
    return {
      id: i + 1,
      lotId: seed.lotId,
      name: seed.name,
      document: `${int(100, 999)}.${int(100, 999)}.${int(100, 999)}-${int(10, 99)}`,
      phone: `(11) 9${int(1000, 9999)}-${int(1000, 9999)}`,
      plate: makePlate(),
      type: seed.type,
      plan: seed.plan,
      spotId,
      price: planPrice(seed.type, seed.plan),
      dueDay: seed.dueDay,
      since: daysAgoAt(int(90, 900), 9),
      active,
      paidMonths: seed.paid && active ? [...paidHistory, monthKeyOf(0)] : paidHistory,
    }
  })
}

export const SUBSCRIBERS: Subscriber[] = buildSubscribers()

// =========================================================================
// Tickets — ~44 abertos e ~182 encerrados nos últimos 30 dias
// =========================================================================

const PAID_METHODS: PayMethod[] = ['pix', 'pix', 'debito', 'debito', 'credito', 'dinheiro']
const TICKET_NOTES = ['', '', '', '', '#lostTicket', '#courtesy', '#valetHandover']

/** Embaralhamento determinístico (Fisher-Yates com o mesmo PRNG). */
function shuffle<T>(list: T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const OPEN_PER_LOT: Record<number, number> = { 1: 18, 2: 14, 3: 12 }

let ticketId = 1
const TICKET_ROWS: Ticket[] = []

/** Abertos — o que está dentro do pátio agora. */
function buildOpenTickets() {
  for (const lot of LOTS) {
    const free = shuffle(SPOTS.filter((s) => s.lotId === lot.id && s.state === 'livre'))
    const target = OPEN_PER_LOT[lot.id] ?? 10
    for (let i = 0; i < target && i < free.length; i++) {
      const spot = free[i]
      // Uma caminhonete às vezes cede a vaga a um carro comum.
      const type: VehicleType = spot.type === 'caminhonete' && rnd() < 0.35 ? 'carro' : spot.type
      const stay = lot.id === 3 && rnd() < 0.3 ? int(600, 2600) : int(8, 480)
      TICKET_ROWS.push({
        id: ticketId++,
        lotId: lot.id,
        spotId: spot.id,
        plate: makePlate(),
        type,
        entryAt: minutesAgo(stay),
        exitAt: null,
        amount: null,
        method: null,
        subscriberId: null,
        note: pick(TICKET_NOTES),
      })
    }
  }

  // Mensalistas que estão no pátio agora — os de vaga fixa entram na sua vaga.
  const inside = SUBSCRIBERS.filter((s) => s.active).slice(0, 8)
  for (const sub of inside) {
    if (rnd() < 0.35) continue
    let spotId = sub.spotId
    if (!spotId) {
      const free = SPOTS.find(
        (s) =>
          s.lotId === sub.lotId &&
          s.state === 'livre' &&
          !TICKET_ROWS.some((t) => t.exitAt === null && t.spotId === s.id)
      )
      if (!free) continue
      spotId = free.id
    }
    if (TICKET_ROWS.some((t) => t.exitAt === null && t.spotId === spotId)) continue
    const spot = SPOTS.find((s) => s.id === spotId)!
    TICKET_ROWS.push({
      id: ticketId++,
      lotId: spot.lotId,
      spotId: spot.id,
      plate: sub.plate,
      type: sub.type,
      entryAt: minutesAgo(int(20, 420)),
      exitAt: null,
      amount: null,
      method: null,
      subscriberId: sub.id,
      note: '',
    })
  }
}

/** Encerrados — 30 dias de histórico com valor calculado pela tarifa real. */
function buildClosedTickets() {
  const closeOne = (lotId: number, entryAt: string, exitAt: string, subscriber: Subscriber | null) => {
    const lotSpots = SPOTS.filter((s) => s.lotId === lotId)
    const spot = lotSpots[Math.floor(rnd() * lotSpots.length)]
    const type: VehicleType = subscriber ? subscriber.type : spot.type
    const charge = computeCharge({
      rate: rateFor(RATES, lotId, type),
      entryAt,
      exitAt,
      isSubscriber: Boolean(subscriber),
    })
    TICKET_ROWS.push({
      id: ticketId++,
      lotId,
      spotId: spot.id,
      plate: subscriber ? subscriber.plate : makePlate(),
      type,
      entryAt,
      exitAt,
      amount: charge.total,
      method: subscriber ? 'mensalista' : pick(PAID_METHODS),
      subscriberId: subscriber ? subscriber.id : null,
      note: pick(TICKET_NOTES),
    })
  }

  const activeSubs = SUBSCRIBERS.filter((s) => s.active)

  // Histórico: 150 saídas espalhadas entre ontem e 29 dias atrás.
  for (let i = 0; i < 150; i++) {
    const lotId = pick([1, 1, 1, 2, 2, 3])
    const day = int(1, 29)
    const hour = int(6, 21)
    const entryAt = daysAgoAt(day, hour, int(0, 59))
    const roll = rnd()
    const duration = roll < 0.6 ? int(40, 240) : roll < 0.85 ? int(240, 600) : roll < 0.96 ? int(600, 1500) : int(1500, 4200)
    const exitAt = new Date(new Date(entryAt).getTime() + duration * 60000).toISOString()
    const sub = rnd() < 0.12 ? activeSubs[Math.floor(rnd() * activeSubs.length)] : null
    closeOne(lotId, entryAt, exitAt, sub)
  }

  // Hoje: 32 saídas, todas antes de agora, para o caixa do dia ter conteúdo.
  const sinceMidnight = Math.max(20, Math.floor((NOW.getTime() - MIDNIGHT.getTime()) / 60000))
  const window = Math.min(640, Math.max(30, sinceMidnight - 10))
  for (let i = 0; i < 32; i++) {
    const exitAgo = 10 + Math.floor((window * i) / 32) + int(0, 8)
    const duration = int(40, 300)
    const exitMs = NOW.getTime() - exitAgo * 60000
    const exitAt = new Date(exitMs).toISOString()
    const entryAt = new Date(exitMs - duration * 60000).toISOString()
    const lotId = pick([1, 1, 2, 2, 3])
    const sub = rnd() < 0.15 ? activeSubs[Math.floor(rnd() * activeSubs.length)] : null
    closeOne(lotId, entryAt, exitAt, sub)
  }
}

buildOpenTickets()
buildClosedTickets()

export const TICKETS: Ticket[] = TICKET_ROWS.sort((a, b) => b.entryAt.localeCompare(a.entryAt))

// =========================================================================
// Caixa do dia — nasce das saídas pagas de hoje, mais sangrias e ajustes.
// Sangrias entram com valor negativo: somar tudo dá o saldo.
// =========================================================================

function buildCashMoves(): CashMove[] {
  const rows: CashMove[] = []
  let id = 1

  for (const ticket of TICKETS) {
    if (!ticket.exitAt) continue
    const exit = new Date(ticket.exitAt)
    if (exit.getTime() < MIDNIGHT.getTime()) continue
    if (ticket.method === 'mensalista' || !ticket.amount) continue
    rows.push({
      id: id++,
      lotId: ticket.lotId,
      at: ticket.exitAt,
      kind: 'entrada',
      amount: ticket.amount,
      method: ticket.method ?? 'dinheiro',
      ticketId: ticket.id,
      note: '',
    })
  }

  // Cobrança de mensalidade recebida no balcão.
  rows.push({
    id: id++,
    lotId: 1,
    at: minutesAgo(Math.min(300, Math.max(15, Math.floor((NOW.getTime() - MIDNIGHT.getTime()) / 60000) - 5))),
    kind: 'entrada',
    amount: SUBSCRIBERS[2].price,
    method: 'pix',
    ticketId: null,
    note: '#subscriptionFee',
  })

  const clamp = (mins: number) => Math.min(mins, Math.max(10, Math.floor((NOW.getTime() - MIDNIGHT.getTime()) / 60000)))

  rows.push({
    id: id++,
    lotId: 1,
    at: minutesAgo(clamp(240)),
    kind: 'sangria',
    amount: -180,
    method: 'dinheiro',
    ticketId: null,
    note: '#withdrawalBank',
  })
  rows.push({
    id: id++,
    lotId: 2,
    at: minutesAgo(clamp(95)),
    kind: 'sangria',
    amount: -120,
    method: 'dinheiro',
    ticketId: null,
    note: '#withdrawalSafe',
  })
  rows.push({
    id: id++,
    lotId: 1,
    at: minutesAgo(clamp(35)),
    kind: 'ajuste',
    amount: -15.5,
    method: 'dinheiro',
    ticketId: null,
    note: '#changeDifference',
  })

  return rows.sort((a, b) => b.at.localeCompare(a.at))
}

export const CASH_MOVES: CashMove[] = buildCashMoves()

// =========================================================================
// Conteúdo do site público
// =========================================================================

/** Planos mensais anunciados no site. `features` é a quantidade de itens
 *  `plans.items.<id>.fN` a renderizar. */
export const MONTHLY_PLANS = [
  { id: 'moto', price: 190, icon: 'motorcycle', features: 4, popular: false },
  { id: 'carro', price: 340, icon: 'car', features: 5, popular: true },
  { id: 'fixa', price: 480, icon: 'parking', features: 6, popular: false },
] as const

export const TESTIMONIALS = [
  { id: 1, seed: 'testi-marina', lotSlug: 'centro' },
  { id: 2, seed: 'testi-rogerio', lotSlug: 'shopping-norte' },
  { id: 3, seed: 'testi-leticia', lotSlug: 'aeroporto' },
] as const

export const HOW_STEPS = ['arrive', 'park', 'leave'] as const

export const FAQ_KEYS = ['cancel', 'transfer', 'lost', 'night', 'guarantee'] as const
