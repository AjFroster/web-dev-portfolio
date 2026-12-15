import { defineConfig, devices } from '@playwright/test';

// Runs against the production build (`astro preview`), the same files Netlify serves.
export default defineConfig({
  testDir: 'tests/e2e',
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:5741' },
  webServer: { command: 'npm run preview', url: 'http://127.0.0.1:5741', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
