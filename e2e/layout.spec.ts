import { readdirSync } from 'node:fs';

import { expect, test, type Page } from '@playwright/test';

import { expectFits } from './fits';

/** Every page the export built, by its path. */
const pages = readdirSync('dist', { recursive: true })
  .map(String)
  .filter((file) => file.endsWith('.html') && !file.startsWith('_') && !file.includes('+not-found'))
  .map((file) => '/' + file.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, ''));

/** Whether React runs the page: it marks the element it renders into. */
async function reactStarted(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const root = document.getElementById('root');
    return !!root && Object.keys(root).some((key) => key.startsWith('__reactContainer'));
  });
}

for (const path of pages) {
  for (const colorScheme of ['dark', 'light'] as const) {
    test(`${path} fits the screen (${colorScheme})`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      // The pre-rendered page alone looks right but does nothing: React must have taken it over.
      expect(await reactStarted(page)).toBe(true);
      await expectFits(page);
      expect(errors).toEqual([]);
    });
  }
}
