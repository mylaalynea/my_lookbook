import { defineConfig } from '@playwright/test';

/**
 * The browser checks: open the exported site (`yarn export:web` first) in a real browser at iPhone
 * sizes, and in desktop windows of three heights. `layout.spec.ts` opens every page, empty, in both color schemes;
 * `flow.spec.ts` uses the app from an empty phone to a saved look.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  // A look takes the placeholder AI up to 4.5 seconds.
  expect: { timeout: 15_000 },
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
    // Opening a HEIC photo is the same at any height.
    { name: 'desktop-short', grepInvert: /HEIC/, use: { viewport: { width: 1280, height: 620 } } },
    { name: 'desktop-tall', grepInvert: /HEIC/, use: { viewport: { width: 1280, height: 1440 } } },
  ],
});
