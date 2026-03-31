// Global test setup
// Mock environment variables needed across all tests
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test'
process.env.BETTER_AUTH_SECRET = 'test-secret-that-is-at-least-32-characters-long'
;(process.env as Record<string, string>).NODE_ENV = 'test'
