import { defineConfig, devices } from '@playwright/test';

// Uses an installed browser channel (default: Chrome). Set PW_CHANNEL=msedge, or
// PW_CHANNEL=chromium after `npx playwright install chromium`.
const channel = process.env.PW_CHANNEL || 'chrome';
// Dedicated ports so e2e never collides with a dev server already running on 3900/5173.
const API_PORT = process.env.E2E_API_PORT || '3911';
const WEB_PORT = process.env.E2E_WEB_PORT || '5181';
const WEB_URL = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: WEB_URL, trace: 'retain-on-failure' },
  projects: [
    { name: 'mobile-360', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 780 }, channel, isMobile: true, hasTouch: true } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 }, channel } },
  ],
  webServer: [
    {
      // No MONGODB_URI -> server starts an auto-seeded in-memory MongoDB (dev only).
      command: 'npm start -w server',
      url: `http://localhost:${API_PORT}/readyz`,
      timeout: 180_000,
      reuseExistingServer: false,
      env: { NODE_ENV: 'development', PORT: API_PORT, CLIENT_ORIGIN: WEB_URL, PUBLIC_BASE_URL: WEB_URL, MONGODB_URI: '' },
    },
    {
      command: `npm run dev -w client -- --port ${WEB_PORT} --bypass-lock`,
      url: WEB_URL,
      timeout: 120_000,
      reuseExistingServer: false,
      env: { VITE_API_BASE_URL: `http://localhost:${API_PORT}/api/v1` },
    },
  ],
});
