import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CASH_MOVES, LOTS, RATES, SPOTS, SUBSCRIBERS, TICKETS } from '@/data/mock'
import {
  computeCharge,
  isValidPlate,
  monthKey,
  normalizePlate,
  rateFor,
  subscriberByPlate,
  suggestSpot,
  ticketByPlate,
  ticketOnSpot,
} from '@/data/query'
import type {
  CashKind,
  CashMove,
  ChargeResult,
  Lot,
  PayMethod,
  Rate,
  Spot,
  Subscriber,
  Ticket,
  VehicleType,
} from '@/data/types'

const nextId = (rows: { id: number }[]) => (rows.length ? Math.max(...rows.map((r) => r.id)) + 1 : 1)

export type EntryError = 'invalidPlate' | 'plateInside' | 'noSpot' | 'spotTaken' | 'spotBlocked'

export interface EntryInput {
  lotId: number
  plate: string
  type: VehicleType
  /** `null` deixa o sistema escolher a vaga livre mais próxima. */
  spotId?: number | null
  note?: string
}

export interface EntryResult {
  ok: boolean
  error?: EntryError
  ticket?: Ticket
  spot?: Spot
  subscriber?: Subscriber
}

export interface ExitResult {
  ok: boolean
  ticket?: Ticket
  charge?: ChargeResult
}

export interface NewSubscriberInput {
  lotId: number
  name: string
  document: string
  phone: string
  plate: string
  type: VehicleType
  plan: Subscriber['plan']
  spotId: number | null
  price: number
  dueDay: number
  active: boolean
}

interface ParkingState {
  lots: Lot[]
  spots: Spot[]
  tickets: Ticket[]
  subscribers: Subscriber[]
  rates: Rate[]
  cash: CashMove[]

  // ---- Pátio ----
  enterVehicle: (input: EntryInput) => EntryResult
  exitVehicle: (ticketId: number, method: PayMethod) => ExitResult
  /** Prévia do valor sem encerrar o ticket — alimenta a memória de cálculo. */
  quote: (ticketId: number, at?: string | null) => ChargeResult | null
  moveTicket: (ticketId: number, spotId: number) => boolean

  // ---- Vagas ----
  setSpotState: (spotId: number, state: Spot['state']) => void
  toggleBlock: (spotId: number) => void

  // ---- Mensalistas ----
  addSubscriber: (input: NewSubscriberInput) => Subscriber
  updateSubscriber: (id: number, patch: Partial<Subscriber>) => void
  removeSubscriber: (id: number) => void
  chargeSubscriber: (id: number, method: PayMethod) => boolean

  // ---- Tarifas ----
  updateRate: (id: number, patch: Partial<Rate>) => void

  // ---- Caixa ----
  addCashMove: (input: { lotId: number; kind: CashKind; amount: number; method: PayMethod; note: string }) => CashMove

  resetDemo: () => void
}

const seed = () => ({
  lots: LOTS,
  spots: SPOTS,
  tickets: TICKETS,
  subscribers: SUBSCRIBERS,
  rates: RATES,
  cash: CASH_MOVES,
})

export const useParkingStore = create<ParkingState>()(
  persist(
    (set, get) => ({
      ...seed(),

      // -------------------------------------------------------------------
      // Entrada de veículo
      // -------------------------------------------------------------------
      enterVehicle({ lotId, plate, type, spotId = null, note = '' }) {
        const normalized = normalizePlate(plate)
        if (!isValidPlate(normalized)) return { ok: false, error: 'invalidPlate' }

        const { spots, tickets, subscribers, lots } = get()
        if (ticketByPlate(tickets, normalized)) return { ok: false, error: 'plateInside' }

        let spot: Spot | undefined
        if (spotId) {
          spot = spots.find((s) => s.id === spotId)
          if (!spot) return { ok: false, error: 'noSpot' }
          if (spot.state === 'bloqueada') return { ok: false, error: 'spotBlocked' }
          if (ticketOnSpot(tickets, spot.id)) return { ok: false, error: 'spotTaken' }
        } else {
          const lot = lots.find((l) => l.id === lotId)
          spot = suggestSpot(spots, tickets, lotId, type, lot) ?? undefined
          if (!spot) return { ok: false, error: 'noSpot' }
        }

        const subscriber = subscriberByPlate(subscribers, normalized)
        const ticket: Ticket = {
          id: nextId(tickets),
          lotId,
          spotId: spot.id,
          plate: normalized,
          type,
          entryAt: new Date().toISOString(),
          exitAt: null,
          amount: null,
          method: null,
          subscriberId: subscriber ? subscriber.id : null,
          note,
        }
        set({ tickets: [ticket, ...tickets] })
        return { ok: true, ticket, spot, subscriber }
      },

      // -------------------------------------------------------------------
      // Saída de veículo — o valor sai da tarifa, mensalista sai zerado
      // -------------------------------------------------------------------
      exitVehicle(ticketId, method) {
        const { tickets, rates, cash } = get()
        const ticket = tickets.find((t) => t.id === ticketId)
        if (!ticket || ticket.exitAt) return { ok: false }

        const exitAt = new Date().toISOString()
        const isSubscriber = ticket.subscriberId !== null
        const charge = computeCharge({
          rate: rateFor(rates, ticket.lotId, ticket.type),
          entryAt: ticket.entryAt,
          exitAt,
          isSubscriber,
        })

        const finalMethod: PayMethod = isSubscriber ? 'mensalista' : method
        const closed: Ticket = { ...ticket, exitAt, amount: charge.total, method: finalMethod }

        // Mensalista não gera dinheiro novo no caixa; isento por tolerância
        // também não. Só o que foi efetivamente cobrado vira movimento.
        const moves = [...cash]
        if (!isSubscriber && charge.total > 0) {
          moves.unshift({
            id: nextId(cash),
            lotId: ticket.lotId,
            at: exitAt,
            kind: 'entrada',
            amount: charge.total,
            method: finalMethod,
            ticketId: ticket.id,
            note: '',
          })
        }

        set({ tickets: tickets.map((t) => (t.id === ticketId ? closed : t)), cash: moves })
        return { ok: true, ticket: closed, charge }
      },

      quote(ticketId, at = null) {
        const { tickets, rates } = get()
        const ticket = tickets.find((t) => t.id === ticketId)
        if (!ticket) return null
        return computeCharge({
          rate: rateFor(rates, ticket.lotId, ticket.type),
          entryAt: ticket.entryAt,
          exitAt: at ?? ticket.exitAt ?? null,
          isSubscriber: ticket.subscriberId !== null,
        })
      },

      moveTicket(ticketId, spotId) {
        const { tickets, spots } = get()
        const ticket = tickets.find((t) => t.id === ticketId)
        const spot = spots.find((s) => s.id === spotId)
        if (!ticket || ticket.exitAt || !spot) return false
        if (spot.state === 'bloqueada' || ticketOnSpot(tickets, spotId)) return false
        set({ tickets: tickets.map((t) => (t.id === ticketId ? { ...t, spotId } : t)) })
        return true
      },

      // -------------------------------------------------------------------
      // Vagas
      // -------------------------------------------------------------------
      setSpotState(spotId, state) {
        set({ spots: get().spots.map((s) => (s.id === spotId ? { ...s, state } : s)) })
      },

      toggleBlock(spotId) {
        const spot = get().spots.find((s) => s.id === spotId)
        if (!spot) return
        const next = spot.state === 'bloqueada' ? (spot.subscriberId ? 'mensalista' : 'livre') : 'bloqueada'
        get().setSpotState(spotId, next)
      },

      // -------------------------------------------------------------------
      // Mensalistas
      // -------------------------------------------------------------------
      addSubscriber(input) {
        const { subscribers, spots } = get()
        const row: Subscriber = {
          id: nextId(subscribers),
          lotId: input.lotId,
          name: input.name,
          document: input.document,
          phone: input.phone,
          plate: normalizePlate(input.plate),
          type: input.type,
          plan: input.plan,
          spotId: input.spotId,
          price: input.price,
          dueDay: input.dueDay,
          since: new Date().toISOString(),
          active: input.active,
          paidMonths: [],
        }
        const nextSpots = input.spotId
          ? spots.map((s) => (s.id === input.spotId ? { ...s, state: 'mensalista' as const, subscriberId: row.id } : s))
          : spots
        set({ subscribers: [row, ...subscribers], spots: nextSpots })
        return row
      },

      updateSubscriber(id, patch) {
        const { subscribers, spots } = get()
        const before = subscribers.find((s) => s.id === id)
        const merged = subscribers.map((s) =>
          s.id === id ? { ...s, ...patch, plate: patch.plate ? normalizePlate(patch.plate) : s.plate } : s
        )
        let nextSpots = spots
        if (before && patch.spotId !== undefined && patch.spotId !== before.spotId) {
          nextSpots = spots.map((s) => {
            if (s.id === before.spotId) return { ...s, state: 'livre' as const, subscriberId: null }
            if (s.id === patch.spotId) return { ...s, state: 'mensalista' as const, subscriberId: id }
            return s
          })
        }
        set({ subscribers: merged, spots: nextSpots })
      },

      removeSubscriber(id) {
        const { subscribers, spots } = get()
        set({
          subscribers: subscribers.filter((s) => s.id !== id),
          spots: spots.map((s) => (s.subscriberId === id ? { ...s, state: 'livre' as const, subscriberId: null } : s)),
        })
      },

      /** Cobrança do mês: marca a competência e lança a entrada no caixa. */
      chargeSubscriber(id, method) {
        const { subscribers, cash } = get()
        const sub = subscribers.find((s) => s.id === id)
        if (!sub) return false
        const key = monthKey()
        if (sub.paidMonths.includes(key)) return false
        const move: CashMove = {
          id: nextId(cash),
          lotId: sub.lotId,
          at: new Date().toISOString(),
          kind: 'entrada',
          amount: sub.price,
          method,
          ticketId: null,
          note: '#subscriptionFee',
        }
        set({
          subscribers: subscribers.map((s) => (s.id === id ? { ...s, paidMonths: [...s.paidMonths, key] } : s)),
          cash: [move, ...cash],
        })
        return true
      },

      // -------------------------------------------------------------------
      // Tarifas
      // -------------------------------------------------------------------
      updateRate(id, patch) {
        set({ rates: get().rates.map((r) => (r.id === id ? { ...r, ...patch } : r)) })
      },

      // -------------------------------------------------------------------
      // Caixa
      // -------------------------------------------------------------------
      addCashMove({ lotId, kind, amount, method, note }) {
        const { cash } = get()
        // Sangria sempre sai negativa para o fechamento fechar somando tudo.
        const signed = kind === 'sangria' ? -Math.abs(amount) : amount
        const move: CashMove = {
          id: nextId(cash),
          lotId,
          at: new Date().toISOString(),
          kind,
          amount: signed,
          method,
          ticketId: null,
          note,
        }
        set({ cash: [move, ...cash] })
        return move
      },

      resetDemo() {
        set(seed())
      },
    }),
    { name: 'pk-data', version: 1 }
  )
)
