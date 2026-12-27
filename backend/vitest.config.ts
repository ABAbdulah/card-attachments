import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Integration tests share one database.
    fileParallelism: false,
    // Password hashing is slow by design, and a busy computer makes it slower.
    testTimeout: 20_000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://subtrack:subtrack@localhost:5440/subtrack_test',
      ANTHROPIC_API_KEY: '',
      REVENUECAT_API_KEY: 'sk_test',
      REVENUECAT_WEBHOOK_SECRET: 'hook-secret',
    },
  },
});
