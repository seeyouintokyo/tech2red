import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  use: { baseURL: 'http://127.0.0.1:3001', viewport: { width: 1440, height: 1000 } },
  webServer: {
    command: 'npm run build && E2E_FIXTURE_FEED=1 SEED_DEFAULT_SOURCES=0 AI_MODE=mock DATA_DIR=test-results/e2e-data-run npm start',
    url: 'http://127.0.0.1:3001/api/health',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
