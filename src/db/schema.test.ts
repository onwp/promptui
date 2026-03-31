import { describe, it, expect } from 'vitest'
import {
  apps,
  appVersions,
  screens,
  screenPatterns,
  screenElements,
  flows,
  flowScreens,
  uiElements,
  prompts,
  appCategories,
} from './schema/apps'
import {
  userProfiles,
  savedScreens,
  collections,
  collectionScreens,
  appRatings,
  promptRatings,
} from './schema/users'
import { user, session, account, verification } from './schema/auth'

describe('database schema structure', () => {
  describe('apps schema', () => {
    it('apps table has required columns', () => {
      const cols = Object.keys(apps)
      expect(cols).toContain('id')
      expect(cols).toContain('name')
      expect(cols).toContain('slug')
      expect(cols).toContain('platform')
      expect(cols).toContain('rating')
      expect(cols).toContain('ratingCount')
      expect(cols).toContain('createdAt')
    })

    it('appVersions has isLatest flag', () => {
      const cols = Object.keys(appVersions)
      expect(cols).toContain('isLatest')
      expect(cols).toContain('appId')
    })

    it('screens has required image fields', () => {
      const cols = Object.keys(screens)
      expect(cols).toContain('imageUrl')
      expect(cols).toContain('thumbnailUrl')
      expect(cols).toContain('blurDataUrl')
      expect(cols).toContain('width')
      expect(cols).toContain('height')
    })

    it('prompts has all prompt types support', () => {
      const cols = Object.keys(prompts)
      expect(cols).toContain('promptType')
      expect(cols).toContain('promptText')
      expect(cols).toContain('qualityScore')
      expect(cols).toContain('positiveVotes')
      expect(cols).toContain('negativeVotes')
    })

    it('junction tables have composite keys', () => {
      expect(Object.keys(screenPatterns)).toContain('screenId')
      expect(Object.keys(screenPatterns)).toContain('pattern')
      expect(Object.keys(screenElements)).toContain('screenId')
      expect(Object.keys(screenElements)).toContain('element')
      expect(Object.keys(appCategories)).toContain('appId')
      expect(Object.keys(appCategories)).toContain('category')
    })

    it('flows support parent-child hierarchy', () => {
      const cols = Object.keys(flows)
      expect(cols).toContain('parentFlowId')
      expect(cols).toContain('appId')
      expect(cols).toContain('name')
    })

    it('flowScreens has ordering', () => {
      expect(Object.keys(flowScreens)).toContain('orderIndex')
    })

    it('uiElements has crop coordinates', () => {
      const cols = Object.keys(uiElements)
      expect(cols).toContain('cropX')
      expect(cols).toContain('cropY')
      expect(cols).toContain('cropWidth')
      expect(cols).toContain('cropHeight')
      expect(cols).toContain('cropImageUrl')
    })
  })

  describe('users schema', () => {
    it('userProfiles has subscription fields', () => {
      const cols = Object.keys(userProfiles)
      expect(cols).toContain('subscriptionTier')
      expect(cols).toContain('lemonsqueezyCustomerId')
      expect(cols).toContain('subscriptionEndsAt')
    })

    it('savedScreens has user-screen relationship', () => {
      const cols = Object.keys(savedScreens)
      expect(cols).toContain('userId')
      expect(cols).toContain('screenId')
      expect(cols).toContain('savedAt')
    })

    it('collections has privacy control', () => {
      expect(Object.keys(collections)).toContain('isPublic')
    })

    it('collectionScreens is junction table', () => {
      const cols = Object.keys(collectionScreens)
      expect(cols).toContain('collectionId')
      expect(cols).toContain('screenId')
    })

    it('appRatings has user-app constraint fields', () => {
      const cols = Object.keys(appRatings)
      expect(cols).toContain('userId')
      expect(cols).toContain('appId')
      expect(cols).toContain('rating')
    })

    it('promptRatings uses boolean voting', () => {
      expect(Object.keys(promptRatings)).toContain('isPositive')
    })
  })

  describe('auth schema (better-auth)', () => {
    it('user table has auth fields', () => {
      const cols = Object.keys(user)
      expect(cols).toContain('id')
      expect(cols).toContain('email')
      expect(cols).toContain('name')
      expect(cols).toContain('emailVerified')
    })

    it('session table has expiry', () => {
      const cols = Object.keys(session)
      expect(cols).toContain('expiresAt')
      expect(cols).toContain('userId')
      expect(cols).toContain('token')
    })

    it('account table has provider info', () => {
      const cols = Object.keys(account)
      expect(cols).toContain('providerId')
      expect(cols).toContain('accountId')
      expect(cols).toContain('userId')
    })

    it('verification table has token and expiry', () => {
      const cols = Object.keys(verification)
      expect(cols).toContain('identifier')
      expect(cols).toContain('value')
      expect(cols).toContain('expiresAt')
    })
  })
})
