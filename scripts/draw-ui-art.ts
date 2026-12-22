/**
 * Draws the shapes of the interface as images: brush strokes and torn paper, whose edges need SVG
 * filters that react-native-svg lacks on iOS, a photo still developing, leopard tape, and the parts of
 * a clothing tag. Run `yarn tsx scripts/draw-ui-art.ts` after changing one, and never edit those files
 * by hand.
 *
 * The other pictures in assets/ui/ (wash, grain, sketch, lettering) are painted, not drawn here:
 * they are copies of the approved UI design plan's artwork.
 *
 * A browser draws them, because the plan was drawn and approved in one: resvg, which draws the icons,
 * gives the same filters visibly different edges. `PLAYWRIGHT_CHROMIUM_PATH` names a local Chromium
 * where Playwright's own can't be downloaded.
 *
 * Shapes and filter settings are the approved plan's. `assets/ui/index.ts` states each size again,
 * and its test compares the two.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium, type Page } from '@playwright/test';

const OUT = join(import.meta.dirname, '../assets/ui');
/** Pixels per point. */
const DENSITY = 3;
/** Of the soft pictures, which have no edge to keep sharp. */
const WEBP_QUALITY = 0.9;
/** Shapes the app tints are drawn in white. */
const TINTED = '#FFFFFF';

interface Drawing {
  readonly width: number;
  readonly height: number;
  /** Where the drawing starts, when it reaches left of or above its own origin. */
  readonly x?: number;
  readonly y?: number;
  /**
   * Written a second time as "@3x". iOS measures a stretching picture's fixed edges at the density
   * in its file name, while the web export only ever asks for the plain name.
   */
  readonly stretches?: boolean;
  /** Written as WebP, a small part of a PNG's size for a picture without sharp edges. */
  readonly soft?: boolean;
  readonly defs?: string;
  readonly body: string;
}

/** A filter that pushes a shape's edge about by noise. */
function roughEdge(
  id: string,
  region: string,
  noise: { readonly frequency: string; readonly octaves: number; readonly seed: number },
  reach: number,
) {
  return `<filter id="${id}" ${region}><feTurbulence type="fractalNoise" baseFrequency="${noise.frequency}" numOctaves="${noise.octaves}" seed="${noise.seed}"/><feDisplacementMap in="SourceGraphic" scale="${reach}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
}

const ink = roughEdge(
  'ink',
  'x="-5%" y="-20%" width="110%" height="140%"',
  { frequency: '.018 .22', octaves: 3, seed: 8 },
  13,
);

function brushStroke(path: string) {
  return { defs: ink, body: `<g filter="url(#ink)" fill="${TINTED}"><path d="${path}"/></g>` };
}

function tornPaper(width: number, height: number, seed: number): Drawing {
  // Just enough that the torn edge isn't cut off.
  const margin = 2.5;
  return {
    width,
    height,
    stretches: true,
    defs: roughEdge(
      'torn',
      'x="-4%" y="-6%" width="108%" height="112%"',
      { frequency: '.03', octaves: 4, seed },
      6,
    ),
    body: `<rect x="${margin}" y="${margin}" width="${width - 2 * margin}" height="${height - 2 * margin}" fill="${TINTED}" filter="url(#torn)"/>`,
  };
}

const LEOPARD = { ground: '#D9A06A', spot: '#9C5B2C', ring: '#2B1712' };
/** The pattern repeats after this many units. */
const REPEAT = 150;
/** `turn` is in degrees. Each arc is [from, to, stroke width], its angles in radians. */
const SPOTS: readonly {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  readonly rx: number;
  readonly ry: number;
  readonly arcs: readonly (readonly [number, number, number])[];
}[] = [
  {
    x: 48.6,
    y: 22.6,
    turn: 284,
    rx: 9.9,
    ry: 8.8,
    arcs: [
      [0.0, 2.46, 5.3],
      [3.13, 5.71, 7.5],
    ],
  },
  {
    x: 97.6,
    y: 10.9,
    turn: 103,
    rx: 11.7,
    ry: 9.9,
    arcs: [
      [0.0, 2.66, 7.2],
      [3.28, 5.71, 5.6],
    ],
  },
  {
    x: 80.4,
    y: 54.9,
    turn: 76,
    rx: 11.6,
    ry: 9.7,
    arcs: [
      [0.0, 2.65, 7.3],
      [3.3, 5.74, 5.5],
    ],
  },
  {
    x: 8.7,
    y: 76.1,
    turn: 334,
    rx: 9.1,
    ry: 6.8,
    arcs: [
      [0.0, 1.42, 7.1],
      [1.87, 3.22, 7.7],
      [3.8, 5.26, 7.0],
    ],
  },
  {
    x: 10.5,
    y: 13.6,
    turn: 234,
    rx: 10.5,
    ry: 9.0,
    arcs: [
      [0.0, 1.31, 5.6],
      [1.93, 3.5, 7.4],
      [3.96, 5.31, 7.4],
    ],
  },
  {
    x: 63.7,
    y: 124.0,
    turn: 244,
    rx: 9.7,
    ry: 7.8,
    arcs: [
      [0.0, 2.51, 7.2],
      [3.23, 5.79, 5.5],
    ],
  },
  {
    x: 128.8,
    y: 43.4,
    turn: 219,
    rx: 11.0,
    ry: 8.4,
    arcs: [
      [0.0, 2.68, 5.5],
      [3.43, 6.01, 5.4],
    ],
  },
  {
    x: 47.1,
    y: 87.8,
    turn: 210,
    rx: 10.8,
    ry: 9.3,
    arcs: [
      [0.0, 2.49, 6.8],
      [3.0, 5.66, 7.1],
    ],
  },
  {
    x: 119.2,
    y: 104.8,
    turn: 240,
    rx: 9.8,
    ry: 7.8,
    arcs: [
      [0.0, 1.42, 7.7],
      [1.9, 3.27, 5.0],
      [3.94, 5.4, 5.2],
    ],
  },
  {
    x: 126.0,
    y: 141.7,
    turn: 240,
    rx: 11.6,
    ry: 8.3,
    arcs: [
      [0.0, 1.44, 7.7],
      [2.11, 3.49, 6.6],
      [4.12, 5.49, 5.5],
    ],
  },
  {
    x: 8.8,
    y: 115.2,
    turn: 51,
    rx: 10.1,
    ry: 9.0,
    arcs: [
      [0.0, 2.36, 6.3],
      [3.04, 5.73, 6.3],
    ],
  },
  {
    x: 39.2,
    y: 55.0,
    turn: 48,
    rx: 11.4,
    ry: 8.3,
    arcs: [
      [0.0, 1.44, 6.0],
      [1.98, 3.44, 5.6],
      [3.96, 5.59, 6.7],
    ],
  },
  {
    x: 83.8,
    y: 94.2,
    turn: 287,
    rx: 11.4,
    ry: 9.3,
    arcs: [
      [0.0, 2.67, 6.7],
      [3.45, 5.87, 5.3],
    ],
  },
];

function leopardPattern() {
  const spots = SPOTS.map(({ x, y, turn, rx, ry, arcs }) => {
    const point = (angle: number) =>
      `${(rx * Math.cos(angle)).toFixed(1)} ${(ry * Math.sin(angle)).toFixed(1)}`;
    const rings = arcs
      .map(
        ([from, to, thickness]) =>
          `<path d="M${point(from)}A${rx} ${ry} 0 0 1 ${point(to)}" fill="none" stroke="${LEOPARD.ring}" stroke-width="${thickness}" stroke-linecap="round"/>`,
      )
      .join('');
    const spot = `<ellipse rx="${rx}" ry="${ry}" fill="${LEOPARD.spot}"/>${rings}`;
    // Drawn again one repeat away on every side, so a spot cut by one edge goes on at the other.
    return [-REPEAT, 0, REPEAT]
      .flatMap((dx) => [-REPEAT, 0, REPEAT].map((dy) => [x + dx, y + dy] as const))
      .map(([cx, cy]) => `<g transform="translate(${cx} ${cy}) rotate(${turn})">${spot}</g>`)
      .join('');
  }).join('');
  return `<pattern id="leopard" width="${REPEAT}" height="${REPEAT}" patternUnits="userSpaceOnUse" patternTransform="scale(.34)"><rect width="${REPEAT}" height="${REPEAT}" fill="${LEOPARD.ground}"/>${spots}</pattern>`;
}

const leopard = leopardPattern();

function tape(length: number): Drawing {
  return {
    width: length,
    height: 24,
    defs: leopard,
    body: `<path d="M2 2L${length - 3} 1L${length - 1} 7L${length - 4} 12L${length - 1} 18L${length - 3} 23L3 22L1 17L4 12L1 7Z" fill="url(#leopard)" opacity=".94"/>`,
  };
}

const drawings: Readonly<Record<string, Drawing>> = {
  brush: {
    width: 361,
    height: 68,
    stretches: true,
    ...brushStroke(
      'M14 16Q90 5 190 8Q290 5 346 13Q356 30 347 53Q260 62 170 59Q80 63 16 55Q6 34 14 16Z',
    ),
  },
  'brush-back': {
    width: 50,
    height: 48,
    ...brushStroke('M6 14Q24 5 43 11Q49 24 43 38Q24 45 7 37Q1 25 6 14Z'),
  },
  // Between the heights the approved screens use, 118 and 222, so neither stretches far.
  paper: tornPaper(357, 160, 3),
  'paper-small': tornPaper(107, 150, 5),
  // As large as the picture in a large print.
  developing: {
    width: 227,
    height: 388,
    soft: true,
    defs: `<filter id="clouds" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .018" numOctaves="4" seed="28"/><feColorMatrix values="0 0 0 0 .46  0 0 0 0 .22  0 0 0 0 .27  0 1.8 0 0 -.62"/></filter>`,
    body: `<rect width="227" height="388" fill="#F3CDD0"/><rect width="227" height="388" filter="url(#clouds)"/>`,
  },
  // One file per length: stretching tape would smear its spots.
  'tape-44': tape(44),
  'tape-60': tape(60),
  'tape-76': tape(76),
  'tape-92': tape(92),
  tag: {
    width: 122,
    height: 48,
    stretches: true,
    body: `<path d="M17 3H119Q121 3 121 6L120 42Q120 45 117 45H17L3 30Q1 24 3 18Z" fill="${TINTED}"/>`,
  },
  // The hole is left open: its color changes with the tag and the scheme.
  'tag-ring': {
    x: 13,
    y: 18,
    width: 12,
    height: 12,
    defs: leopard,
    body: `<path fill-rule="evenodd" d="M13.5 24a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0ZM16.4 24a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z" fill="url(#leopard)"/><circle cx="19" cy="24" r="5.5" fill="none" stroke="#8A5A2B"/>`,
  },
  'tag-string': {
    x: -18,
    y: 11,
    width: 39,
    height: 21,
    body: `<path d="M19 24C8 14 -6 12 -14 20C-20 27 -10 33 -2 30C6 27 13 26 19 24" fill="none" stroke="${TINTED}" stroke-width="1.8" stroke-linecap="round"/>`,
  },
};

/** Playwright takes no WebP screenshots, but its browser can write one. */
async function toWebp(page: Page, png: Buffer): Promise<Buffer> {
  const url = await page.evaluate(
    async ([source, quality]) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d')!.drawImage(image, 0, 0);
      return canvas.toDataURL('image/webp', quality);
    },
    [`data:image/png;base64,${png.toString('base64')}`, WEBP_QUALITY] as const,
  );
  return Buffer.from(url.split(',')[1]!, 'base64');
}

async function draw() {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
  });
  const page = await browser.newPage({ deviceScaleFactor: DENSITY });
  for (const [name, drawing] of Object.entries(drawings)) {
    const {
      width,
      height,
      x = 0,
      y = 0,
      stretches = false,
      soft = false,
      defs = '',
      body,
    } = drawing;
    await page.setViewportSize({ width, height });
    await page.setContent(
      `<body style="margin: 0"><svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}" style="display: block"><defs>${defs}</defs>${body}</svg></body>`,
    );
    const png = await page.screenshot({ omitBackground: true });
    const picture = soft ? await toWebp(page, png) : png;
    const file = `${name}.${soft ? 'webp' : 'png'}`;
    for (const path of stretches ? [file, `${name}@${DENSITY}x.png`] : [file]) {
      writeFileSync(join(OUT, path), picture);
      console.log(`wrote assets/ui/${path}`);
    }
  }
  await browser.close();
}

void draw();
