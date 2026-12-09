import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT || 3000);
const baseURL = `http://localhost:${PORT}`;
// Locally you can reuse an installed Chrome: PW_CHANNEL=chrome npx playwright test
const channel = process.env.PW_CHANNEL;

export default defineConfig({
  testDir: './tests',
  fullyParallel: false, // the demo app keeps state in memory; specs reset it in beforeEach
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }], ['github']] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: process.env.CI ? 'retain-on-failure' : 'off',
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'llm-eval', testDir: './tests/llm' },
    { name: 'desktop-chrome', testDir: './tests/ui', use: { ...devices['Desktop Chrome'], ...(channel ? { channel } : {}) } },
    { name: 'mobile-android', testDir: './tests/ui', use: { ...devices['Pixel 7'], ...(channel ? { channel } : {}) } },
  ],
  webServer: {
    command: 'node app/server.js',
    url: `${baseURL}/api/products`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT) },
  },
});
