import { readFileSync } from 'node:fs';

import { expect, test, type FileChooser, type Locator, type Page } from '@playwright/test';
import { Resvg } from '@resvg/resvg-js';

import { expectFits } from './fits';

/**
 * After a file picker opens, Chromium can hold back every `canvas.toBlob()` for a second, on an empty
 * page too. A film takes 24 of them, one after another, and six photos 12.
 */
const SLOW_PICTURES = { timeout: 40_000 };

/** The whole app once, from an empty phone to a saved look, with the placeholder AI. */
test('films, adds clothes, asks, retries a look and finds it saved', async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  const film = button(page, 'Film my video');
  await expect(film).toBeVisible();
  await expectFits(page);
  await chooseFiles(page, () => film.click(), 'src/capture/fixtures/turn.webm');

  await expect(button(page, 'That’s my closet')).toBeDisabled(SLOW_PICTURES);
  await expectFits(page);
  await button(page, 'Add more').click();
  await expect(button(page, 'Photos')).toBeVisible();
  await expectFits(page);
  await chooseFiles(page, () => button(page, 'Photos').click(), clothes(6));
  await expect(garments(page)).toHaveCount(6, SLOW_PICTURES);
  await expect.poll(() => cornerColor(garments(page).first())).toEqual([255, 255, 255]);
  await expect(button(page, 'Photos')).toBeHidden();
  await expectFits(page);
  await button(page, 'That’s my closet').click();

  const words = page.getByRole('textbox', { name: 'Tell me, or send a picture' });
  await expect(button(page, 'Show me 3 looks')).toBeDisabled();
  await expectFits(page);
  await expect(words).toBeInViewport({ ratio: 1 });
  await expect(button(page, 'Photos')).toBeInViewport({ ratio: 1 });
  await expectEndsWithinTallestPhone(button(page, 'Show me 3 looks'));
  await words.fill('Rooftop dinner [fail bolder]');
  await button(page, 'Show me 3 looks').click();

  await expect(look(page, 'Safe, developing')).toBeVisible();
  await expect(button(page, 'Choose this one')).toBeHidden();
  await expectFits(page);
  await expectDrawn(page, 'Safe look');
  await expect(button(page, 'Choose this one')).toBeEnabled();
  await expectFits(page);
  await expect(look(page, 'Adventurous')).toBeVisible();
  await expect(look(page, 'Bolder, failed')).toBeDisabled();
  await expect(look(page, 'Adventurous')).toBeInViewport({ ratio: 0.8 });
  await expectFits(page);

  await button(page, 'Back').click();
  await expectFits(page);
  await button(page, 'See my looks').click();
  await button(page, 'Try the Bolder look again').click();
  await look(page, 'Bolder').click();
  await expectDrawn(page, 'Bolder look');
  await expectFits(page);
  await button(page, 'Choose this one').click();

  await expectDrawn(page, 'The look you picked');
  await expectFits(page);
  await page.reload();
  await expectDrawn(page, 'The look you picked');
  await expect(button(page, 'See my lookbook')).toBeInViewport({ ratio: 1 });
  await button(page, 'See my lookbook').click();

  await expectDrawn(page, 'You in the bolder look');
  await expect(
    page.getByText('Rooftop dinner [fail bolder]').filter({ visible: true }),
  ).toBeVisible();
  await expectFits(page);
  await button(page, 'Ask for a new look').click();

  await expect(words).toHaveValue('');
  await button(page, 'Closet').click();
  await expect(garments(page)).toHaveCount(6);
  await expectFits(page);
  await button(page, 'Add clothes').click();
  await chooseFiles(page, () => button(page, 'Photos').click(), clothes(1));
  await expect(garments(page)).toHaveCount(7, SLOW_PICTURES);
  await expect(button(page, 'Photos')).toBeHidden();
  await expectFits(page);
  expect(errors).toEqual([]);
});

/** As on Windows: a browser there may give HEIC no type, and only Safari opens it. */
test('adds an iPhone photo in HEIC, upright and in its own colors', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/clothes');
  await button(page, 'Add more').click();
  await chooseFiles(page, () => button(page, 'Photos').click(), [
    {
      name: 'IMG_0001.HEIC',
      mimeType: '',
      // Its top is Display P3 (60, 160, 80), which is (0, 163, 70) in a browser's own colors.
      buffer: readFileSync('src/capture/fixtures/shirt.heic'),
    },
    ...clothes(1),
  ]);
  await expect(garments(page)).toHaveCount(2, SLOW_PICTURES);
  await expect
    .poll(async () => {
      const colors = await Promise.all((await garments(page).all()).map(cornerColor));
      return colors.some((color) => color && isNear(color, [0, 163, 70]));
    })
    .toBe(true);
});

/** In a taller window the main button stays near what it is for. */
async function expectEndsWithinTallestPhone(control: Locator): Promise<void> {
  const box = (await control.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(956);
}

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

/** A small print on the pick screen, named by its mood and what became of it. */
function look(page: Page, name: string) {
  return page.getByRole('radio', { name, exact: true });
}

/** The closet's prints, once the placeholder has said what is on them. */
function garments(page: Page) {
  return page.getByRole('img', { name: /^placeholder / });
}

/** An `<img>` counts as visible with its file missing, so this waits for the picture itself. */
async function expectDrawn(page: Page, name: string): Promise<void> {
  const picture = page.getByRole('img', { name, exact: true });
  await expect(picture).toBeVisible();
  await expect
    .poll(() =>
      picture.evaluate((element) => {
        const image = element.querySelector('img') ?? element;
        return image instanceof HTMLImageElement ? image.naturalWidth : 0;
      }),
    )
    .toBeGreaterThan(0);
}

/** The color in the top left corner of a picture's file, once it has loaded. */
function cornerColor(picture: Locator): Promise<number[] | null> {
  return picture.evaluate((element) => {
    const image = element.querySelector('img') ?? element;
    if (!(image instanceof HTMLImageElement) || !image.naturalWidth) return null;
    const context = document.createElement('canvas').getContext('2d')!;
    context.drawImage(image, 0, 0);
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  });
}

/** Saving a photo as JPEG moves its colors a little. */
function isNear(color: number[], expected: number[]): boolean {
  return color.every((value, index) => Math.abs(value - expected[index]!) <= 4);
}

async function chooseFiles(
  page: Page,
  open: () => Promise<void>,
  files: Parameters<FileChooser['setFiles']>[0],
): Promise<void> {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), open()]);
  await chooser.setFiles(files);
  // Often ends the slow spell that SLOW_PICTURES allows for.
  await page.mouse.move(0, 0);
}

/** Cut-outs of one plain color each, see-through around it, wide enough for the placeholder to read. */
function clothes(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    name: `garment-${index}.png`,
    mimeType: 'image/png',
    buffer: new Resvg(
      `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400">
        <rect x="50" y="50" width="200" height="300" fill="hsl(${index * 60}, 60%, 60%)" />
      </svg>`,
    )
      .render()
      .asPng(),
  }));
}
