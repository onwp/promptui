'use client'

import { create } from 'zustand'
import type { BrowseFilters, Platform } from '@/types'

interface ScreenModalState {
  screenId: string | null
  isOpen: boolean
}

interface UIState {
  // Screen Modal
  screenModal: ScreenModalState
  openScreenModal: (screenId: string) => void
  closeScreenModal: () => void

  // Browse Filters
  filters: BrowseFilters
  setFilters: (filters: Partial<BrowseFilters>) => void
  resetFilters: () => void

  // Sidebar
  sidebarOpen: boolean
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void

  // Mobile Menu
  mobileMenuOpen: boolean
  toggleMobileMenu: () => void
  setMobileMenuOpen: (open: boolean) => void
}

const defaultFilters: BrowseFilters = {
  platform: 'ios' as Platform,
  categories: [],
  patterns: [],
  elements: [],
  flowActions: [],
  sort: 'latest',
}

export const useUIStore = create<UIState>((set) => ({
  // Screen Modal
  screenModal: { screenId: null, isOpen: false },
  openScreenModal: (screenId) =>
    set({ screenModal: { screenId, isOpen: true } }),
  closeScreenModal: () =>
    set({ screenModal: { screenId: null, isOpen: false } }),

  // Browse Filters
  filters: defaultFilters,
  setFilters: (newFilters) =>
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    })),
  resetFilters: () => set({ filters: defaultFilters }),

  // Sidebar
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  // Mobile Menu
  mobileMenuOpen: false,
  toggleMobileMenu: () =>
    set((state) => ({ mobileMenuOpen: !state.mobileMenuOpen })),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
}))
