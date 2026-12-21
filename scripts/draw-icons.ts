/**
 * Draws the app icon, favicon, splash images and README logo from the brand
 * (src/brand/). Run `yarn icons` after changing it; never edit the PNGs by hand.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { Resvg } from '@resvg/resvg-js';

import { brand, brandColor, brandFont, brandFontFile, type Scheme } from '../src/brand/brand';
import { tile } from '../src/brand/tile';

const ROOT = join(import.meta.dirname, '..');
const SIZE = 1024;

const font = {
  fontFiles: [
    createRequire(import.meta.url).resolve(
      `${brandFont.package}/${brandFontFile(brandFont.faces[tile.weight])}`,
    ),
  ],
  loadSystemFonts: false,
  defaultFontFamily: brandFont.family,
};

/** The monogram on its tile, as SVG. `radius` is a share of the width, like tile.radius. */
function monogram(scheme: Scheme, radius: number) {
  const size = SIZE * tile.letters;
  // Capitals are about 0.73 em tall, so half of that below the middle centers them.
  const baseline = SIZE / 2 + size * 0.365;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
    <rect width="${SIZE}" height="${SIZE}" rx="${SIZE * radius}" fill="${brandColor(scheme, 'text')}"/>
    <text x="${SIZE / 2}" y="${baseline}" text-anchor="middle" font-weight="${tile.weight}" font-size="${size}" fill="${brandColor(scheme, 'ground')}">${brand.monogram}</text>
  </svg>`;
}

/** Renders `svg` to `path`, relative to the repository root. */
function write(path: string, svg: string, width: number) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: width }, font }).render().asPng();
  mkdirSync(dirname(join(ROOT, path)), { recursive: true });
  writeFileSync(join(ROOT, path), png);
  console.log(`wrote ${path}`);
}

// Full bleed: iOS rounds the corners.
write('assets/icon.png', monogram('light', 0), SIZE);
write('assets/splash-icon.png', monogram('light', tile.radius), SIZE);
write('assets/splash-icon-dark.png', monogram('dark', tile.radius), SIZE);
write('assets/favicon.png', monogram('light', tile.radius), 48);
write('docs/brand/logo-light.png', monogram('light', tile.radius), 256);
write('docs/brand/logo-dark.png', monogram('dark', tile.radius), 256);
