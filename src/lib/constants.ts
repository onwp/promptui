// App constants
export const APP_NAME = 'PromptUI'
export const APP_DESCRIPTION = 'AI prompts for mobile UI recreation'

// Subscription limits
export const FREE_SAVES_LIMIT = 50
export const PRO_PRICE = 10 // USD per month (billed yearly)

// API routes
export const API_ROUTES = {
  APPS: '/api/apps',
  SCREENS: '/api/screens',
  PROMPTS: '/api/prompts',
  FLOWS: '/api/flows',
  USER: '/api/user',
  AUTH: '/api/auth',
  WEBHOOKS: '/api/webhooks',
} as const

// Image sizes
export const IMAGE_SIZES = {
  BLUR: 15,
  THUMBNAIL: 200,
  SMALL: 400,
  MEDIUM: 800,
  LARGE: 1200,
} as const

// Grid configurations
export const GRID_COLS = {
  MOBILE: 2,
  TABLET: 3,
  DESKTOP: 5,
} as const

// Pagination
export const DEFAULT_PAGE_SIZE = 20
/** Apps and search-result grids paginate in blocks of 24 (4 columns × 6 rows). */
export const APPS_PAGE_SIZE = 24
/** Search inputs and metadata are clamped to this length to bound work. */
export const MAX_SEARCH_QUERY_LENGTH = 200
/** Per-filter array length cap for search queries (prevents DoS via giant IN clauses). */
export const MAX_SEARCH_FILTER_ITEMS = 20
/** Hard caps on user-owned resources. */
export const MAX_COLLECTIONS_PER_USER = 100
export const MAX_SCREENS_PER_COLLECTION = 500

// Sort options
export const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'top', label: 'Top Rated' },
  { value: 'animations', label: 'Animations' },
] as const

// Prompt types with labels
export const PROMPT_TYPES = [
  { value: 'v0', label: 'v0/Lovable', description: 'Tailwind CSS, shadcn/ui' },
  { value: 'claude_cli', label: 'Claude CLI', description: 'Detailed, file structure' },
  { value: 'cursor', label: 'Cursor', description: 'Inline comments' },
  { value: 'react_native', label: 'React Native', description: 'Expo, StyleSheet' },
  { value: 'swift', label: 'Swift', description: 'SwiftUI, iOS patterns' },
] as const
