import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SpotState, VehicleType } from '@/data/types'

/** Rascunho da entrada em digitação — sobrevive a um F5 no meio do movimento. */
export interface EntryDraft {
  plate: string
  type: VehicleType
  /** `null` = deixar o sistema sugerir a vaga. */
  spotId: number | null
  note: string
}

export const EMPTY_DRAFT: EntryDraft = { plate: '', type: 'carro', spotId: null, note: '' }

interface DeskState {
  /** Unidade selecionada em toda a operação. */
  lotId: number
  /** Busca por placa na lista do pátio. */
  search: string
  /** Filtro por tipo de veículo — `todos` mostra tudo. */
  typeFilter: VehicleType | 'todos'
  /** Filtro do mapa de vagas. */
  stateFilter: SpotState | 'todos'
  sectorFilter: number | 'todos'
  draft: EntryDraft

  setLot: (id: number) => void
  setSearch: (value: string) => void
  setTypeFilter: (value: VehicleType | 'todos') => void
  setStateFilter: (value: SpotState | 'todos') => void
  setSectorFilter: (value: number | 'todos') => void
  patchDraft: (patch: Partial<EntryDraft>) => void
  resetDraft: () => void
  clearFilters: () => void
}

export const useDeskStore = create<DeskState>()(
  persist(
    (set, get) => ({
      lotId: 1,
      search: '',
      typeFilter: 'todos',
      stateFilter: 'todos',
      sectorFilter: 'todos',
      draft: { ...EMPTY_DRAFT },

      setLot(id) {
        set({ lotId: id, sectorFilter: 'todos', draft: { ...get().draft, spotId: null } })
      },
      setSearch(value) {
        set({ search: value })
      },
      setTypeFilter(value) {
        set({ typeFilter: value })
      },
      setStateFilter(value) {
        set({ stateFilter: value })
      },
      setSectorFilter(value) {
        set({ sectorFilter: value })
      },
      patchDraft(patch) {
        set({ draft: { ...get().draft, ...patch } })
      },
      resetDraft() {
        set({ draft: { ...EMPTY_DRAFT } })
      },
      clearFilters() {
        set({ search: '', typeFilter: 'todos', stateFilter: 'todos', sectorFilter: 'todos' })
      },
    }),
    {
      name: 'pk-desk',
      partialize: (s) => ({ lotId: s.lotId, draft: s.draft }),
    }
  )
)
