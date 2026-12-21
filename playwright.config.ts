import { defineConfig } from '@playwright/test';

/**
 * The layout check: opens the exported site (`yarn export:web` first) in a
 * real browser at iPhone sizes, and at one desktop size, in both color schemes.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:8123',
    // A machine with its own Chromium (not Playwright's download) names it here.
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: 'expo serve --port 8123',
    url: 'http://localhost:8123',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'iphone-se',
      use: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true },
    },
    {
      name: 'iphone',
      use: { viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true },
    },
    {
      name: 'iphone-pro-max',
      use: { viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true },
    },
    // Only has to fit: the design is for phones.
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
});
