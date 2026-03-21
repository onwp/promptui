'use client'

import { create } from 'zustand'
import type { UserProfile } from '@/types'

interface UserState {
  user: UserProfile | null
  isLoading: boolean
  setUser: (user: UserProfile | null) => void
  setLoading: (loading: boolean) => void
  isPro: () => boolean
}

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  setLoading: (isLoading) => set({ isLoading }),
  isPro: () => {
    const user = get().user
    if (!user) return false
    const tier = user.subscriptionTier
    if (tier !== 'pro' && tier !== 'max') return false
    if (user.subscriptionEndsAt && new Date(user.subscriptionEndsAt) <= new Date()) return false
    return true
  },
}))
