export type Platform = 'ios' | 'web'
export type SubscriptionTier = 'free' | 'pro' | 'max'
export type PromptType = 'v0' | 'claude_cli' | 'cursor' | 'react_native' | 'swift'

// ============================================
// CONTENT TYPES
// ============================================

export interface App {
  id: string
  name: string
  slug: string
  platform: Platform
  tagline: string | null
  iconUrl: string | null
  rating: number
  ratingCount: number
  isNew: boolean
  createdAt?: string
  updatedAt?: string
  // Relations
  categories?: string[]
  versions?: AppVersion[]
  screensCount?: number
  // Preview
  previewUrl?: string
}

export interface AppVersion {
  id: string
  appId: string
  versionLabel: string | null
  isLatest: boolean
  uploadedAt: string
  // Relations
  screens?: Screen[]
}

export interface Screen {
  id: string
  appId: string
  versionId?: string
  imageUrl: string
  thumbnailUrl: string | null
  blurDataUrl?: string | null
  width?: number | null
  height?: number | null
  isHighlight: boolean
  uploadDate?: string
  // Relations
  patterns?: string[]
  elements?: string[]
  prompts?: Prompt[]
  app?: App
}

export interface Flow {
  id: string
  appId: string
  name: string
  flowAction: string | null
  parentFlowId: string | null
  createdAt: string
  // Relations
  screens?: Screen[]
  children?: Flow[]
}

export interface UIElement {
  id: string
  screenId: string
  elementType: string
  cropX: number | null
  cropY: number | null
  cropWidth: number | null
  cropHeight: number | null
  cropImageUrl: string | null
  // Relations
  screen?: Screen
}

export interface Prompt {
  id: string
  screenId: string
  promptType: PromptType
  promptText: string
  qualityScore: number | null
  positiveVotes: number
  negativeVotes: number
  generatedAt: string
}

// ============================================
// USER TYPES
// ============================================

export interface UserProfile {
  id: string
  displayName: string | null
  avatarUrl: string | null
  subscriptionTier: SubscriptionTier
  lemonsqueezyCustomerId: string | null
  subscriptionEndsAt: string | null
  createdAt: string
}

export interface SavedScreen {
  id: string
  userId: string
  screenId: string
  savedAt: string
  // Relations
  screen?: Screen
}

export interface Collection {
  id: string
  userId: string
  name: string
  description: string | null
  isPublic: boolean
  createdAt: string
  // Relations
  screens?: Screen[]
}

// ============================================
// API TYPES
// ============================================

export interface ApiResponse<T> {
  data: T
  meta?: {
    total: number
    page: number
    pageSize: number
  }
}

export interface ApiError {
  error: {
    code: string
    message: string
    details?: unknown
  }
}

// ============================================
// FILTER TYPES
// ============================================

export interface BrowseFilters {
  platform: Platform
  categories: string[]
  patterns: string[]
  elements: string[]
  flowActions: string[]
  sort: 'latest' | 'popular' | 'top' | 'animations'
}

export interface SearchParams {
  query: string
  contentType: 'apps' | 'screens' | 'flows' | 'elements'
  platform?: Platform
  filters?: Partial<BrowseFilters>
}

// ============================================
// TAXONOMY TYPES
// ============================================

export const IOS_CATEGORIES = [
  'Business',
  'AI',
  'Food & Drink',
  'Finance',
  'Lifestyle',
  'Travel & Transportation',
  'Shopping',
  'Education',
  'Medical',
  'Entertainment',
  'Social',
  'Productivity',
  'Health & Fitness',
] as const

export const SCREEN_PATTERNS = [
  'Login',
  'Signup',
  'Home',
  'My Account & Profile',
  'Payment Method',
  'Filter & Sort',
  'Notifications',
  'Subscription & Paywall',
  'Welcome & Get Started',
  'Settings',
  'Search Results',
  'Product Detail',
] as const

export const UI_ELEMENTS = [
  'Button',
  'Card',
  'Tab Bar',
  'Progress Indicator',
  'Text Field',
  'Table',
  'Stacked List',
  'Bottom Sheet',
  'Toggle',
  'Modal',
  'Navigation Bar',
  'Avatar',
] as const

export const FLOW_ACTIONS = [
  'Onboarding',
  'Creating Account',
  'Logging In',
  'Editing Profile',
  'Subscribing & Upgrading',
  'Chatting & Sending Messages',
  'Checkout',
  'Filtering & Sorting',
  'Browsing Tutorial',
] as const

export const WEB_CATEGORIES = [
  'Social',
  'Portfolio',
  'Technology',
  'Shopping',
  'Business',
] as const

export const WEB_SECTIONS = [
  'Hero',
  'Showcase',
  'Social Proof',
  'Footer',
  'Features',
  'FAQ',
  'How It Works',
  'Stats',
  'Pricing',
  'About',
] as const
