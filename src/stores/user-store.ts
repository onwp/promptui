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
  isPro: () => get().user?.subscriptionTier === 'pro',
}))
