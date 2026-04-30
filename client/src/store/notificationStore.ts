import { create } from 'zustand'
import { Bell, MessageCircle, Zap, Sparkles, Heart } from 'lucide-react'

export interface Notification {
  id: string
  title: string
  text: string
  time: string
  icon: any
  color: string
  read: boolean
  createdAt: number
}

interface NotificationState {
  notifications: Notification[]
  unreadCount: number
  addNotification: (notif: Omit<Notification, 'id' | 'read' | 'createdAt'>) => void
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  clearAll: () => void
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [
    { 
      id: '1', 
      title: 'Welcome to Evara', 
      text: 'Start creating your own unique AI companions!', 
      time: 'Just now', 
      icon: Sparkles, 
      color: '#8B5CF6', 
      read: false,
      createdAt: Date.now()
    },
    { 
      id: '2', 
      title: 'New Feature', 
      text: 'Adaptive AI personalities are now live.', 
      time: '1h ago', 
      icon: Zap, 
      color: '#F59E0B', 
      read: true,
      createdAt: Date.now() - 3600000
    }
  ],
  unreadCount: 1,

  addNotification: (notif) => set((state) => {
    const newNotif = {
      ...notif,
      id: Math.random().toString(36).substring(7),
      read: false,
      createdAt: Date.now()
    }
    const updated = [newNotif, ...state.notifications]
    return { 
      notifications: updated,
      unreadCount: updated.filter(n => !n.read).length
    }
  }),

  markAsRead: (id) => set((state) => {
    const updated = state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
    return {
      notifications: updated,
      unreadCount: updated.filter(n => !n.read).length
    }
  }),

  markAllAsRead: () => set((state) => ({
    notifications: state.notifications.map(n => ({ ...n, read: true })),
    unreadCount: 0
  })),

  clearAll: () => set({ notifications: [], unreadCount: 0 })
}))
