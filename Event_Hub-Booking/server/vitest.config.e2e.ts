import { defineConfig } from 'vitest/config';

const TEST_DB = process.env.TEST_DATABASE_URL ?? 'postgresql://eventhub:eventhub@localhost:5432/eventhub_test?schema=public';

export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['./test/global-setup.ts'],
    env: {
      DATABASE_URL: TEST_DB,
      UPLOAD_DIR: 'uploads-test',
      EXPOSE_OTP: 'true',
      DEMO_AUTOREPLY: 'true',
      AUTOREPLY_SEEN_MS: '100',
      AUTOREPLY_REPLY_MS: '300',
    },
    // Các test e2e dùng chung một database nên chạy tuần tự.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
