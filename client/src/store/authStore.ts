import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../lib/api'
import { supabase } from '../lib/supabase'

interface User {
  id: string
  email: string
  name: string
  age?: number
}

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  isChecking: boolean
  login: (credentials: any) => Promise<void>
  signup: (data: any) => Promise<void>
  loginWithGoogle: () => Promise<void>
  logout: () => void
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isLoading: false,
      isChecking: true,

      login: async (credentials) => {
        set({ isLoading: true })
        try {
          const res = await api.post('/auth/login', credentials)
          set({ user: res.data.user, token: res.data.token, isLoading: false })
          localStorage.setItem('evara-token', res.data.token)
        } catch (err: any) {
          set({ isLoading: false })
          throw err.response?.data?.error || 'Login failed'
        }
      },

      signup: async (data) => {
        set({ isLoading: true })
        try {
          const res = await api.post('/auth/signup', data)
          set({ user: res.data.user, token: res.data.token, isLoading: false })
          localStorage.setItem('evara-token', res.data.token)
        } catch (err: any) {
          set({ isLoading: false })
          throw err.response?.data?.error || 'Signup failed'
        }
      },

      loginWithGoogle: async () => {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin + '/dashboard'
          }
        })
        if (error) throw error.message
      },

      logout: () => {
        set({ user: null, token: null })
        localStorage.removeItem('evara-token')
      },

      checkAuth: async () => {
        let token = localStorage.getItem('evara-token')
        
        // If no backend token, check if we have a Supabase session (e.g. from Google Login)
        if (!token) {
          const { data: { session } } = await supabase.auth.getSession()
          if (session) {
            try {
              const res = await api.post('/auth/sync', { supabaseToken: session.access_token })
              const userData = res.data.user
              const userToken = res.data.token
              
              set({ 
                user: userData, 
                token: userToken,
                isChecking: false
              })
              localStorage.setItem('evara-token', userToken)
              return 
            } catch (err) {
              console.error('Failed to sync supabase session:', err)
            }
          }
        }

        if (!token) {
          set({ isChecking: false })
          return
        }

        try {
          const res = await api.get('/auth/me')
          const email = res.data.email || ''
          set({ 
            user: { 
              id: res.data.userId, 
              email: email, 
              name: res.data.name || email.split('@')[0],
              age: res.data.age
            }, 
            token,
            isChecking: false 
          })
        } catch (err) {
          console.error('CheckAuth failed:', err)
          set({ user: null, token: null, isChecking: false })
          localStorage.removeItem('evara-token')
        }
      },
    }),
    {
      name: 'evara-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
)
