import { create } from 'zustand'
import api from '../lib/api'

export interface Companion {
  id: string
  name: string
  emoji: string
  personality_mode: string
  backstory?: string
  style: string
  warmth: number
  playfulness: number
  depth: number
  flirtiness: number
  is_public: boolean
  is_nsfw: boolean
  image_url?: string
  first_message?: string
  tags?: string[]
  voice_id?: string
  voice_pitch?: number
  voice_rate?: number
  relationships?: {
    total_messages: number
    last_active: string
  }
}

interface CompanionState {
  companions: Companion[]
  publicCompanions: Companion[]
  currentCompanion: Companion | null
  isLoading: boolean
  fetchCompanions: () => Promise<void>
  fetchPublicCompanions: () => Promise<void>
  fetchOne: (id: string) => Promise<void>
  createCompanion: (data: any) => Promise<Companion>
  deleteCompanion: (id: string) => Promise<void>
}

export const useCompanionStore = create<CompanionState>((set, get) => ({
  companions: [],
  publicCompanions: [],
  currentCompanion: null,
  isLoading: false,

  fetchCompanions: async () => {
    set({ isLoading: true })
    try {
      const res = await api.get('/companions')
      set({ companions: res.data, isLoading: false })
    } catch {
      set({ isLoading: false })
    }
  },

  fetchPublicCompanions: async () => {
    try {
      const res = await api.get('/companions/public')
      set({ publicCompanions: res.data })
    } catch {}
  },

  fetchOne: async (id) => {
    set({ isLoading: true })
    try {
      const res = await api.get(`/companions/${id}`)
      set({ currentCompanion: res.data, isLoading: false })
    } catch {
      set({ isLoading: false })
    }
  },

  createCompanion: async (data) => {
    set({ isLoading: true })
    try {
      const res = await api.post('/companions', data)
      set((state) => ({ 
        companions: [res.data, ...state.companions],
        isLoading: false 
      }))
      return res.data
    } catch (err: any) {
      set({ isLoading: false })
      throw err.response?.data?.error || 'Failed to create companion'
    }
  },

  deleteCompanion: async (id) => {
    try {
      await api.delete(`/companions/${id}`)
      set((state) => ({
        companions: state.companions.filter(c => c.id !== id)
      }))
    } catch (err: any) {
      throw err.response?.data?.error || 'Failed to delete'
    }
  }
}))
