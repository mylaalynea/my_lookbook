import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from '@jest/globals';

import * as art from './index';

/** Each picture by the name of its file, without density or extension. */
const pictures: Record<string, art.Artwork> = {
  'wash-light': art.wash.light,
  'wash-dark': art.wash.dark,
  'grain-light': art.grain.light,
  'grain-dark': art.grain.dark,
  sketch: art.sketch,
  'lettering-light': art.lettering.light,
  'lettering-dark': art.lettering.dark,
  brush: art.brush,
  'brush-back': art.backBrush,
  paper: art.paper,
  'paper-small': art.paperSmall,
  developing: art.developing,
  'tape-44': art.tape[44],
  'tape-60': art.tape[60],
  'tape-76': art.tape[76],
  'tape-92': art.tape[92],
  tag: art.tag,
  'tag-ring': art.tagRing,
  'tag-string': art.tagString,
};

const files = readdirSync(__dirname).filter((file) => /\.(png|webp)$/.test(file));

/** Width and height in pixels, from a PNG's or a WebP's header. */
function pixelSize(file: string): [number, number] {
  const bytes = readFileSync(join(__dirname, file));
  if (file.endsWith('.png')) return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  const format = bytes.toString('latin1', 12, 16);
  if (format === 'VP8X') return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1];
  if (format === 'VP8 ') return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  if (format === 'VP8L') {
    const packed = bytes.readUInt32LE(21);
    return [(packed & 0x3fff) + 1, ((packed >>> 14) & 0x3fff) + 1];
  }
  throw new Error(`${file}: unknown WebP format ${format}`);
}

/** The name `index.ts` asks for, without density or extension. */
const pictureOf = (file: string) => file.replace(/(@\dx)?\.\w+$/, '');

describe('interface artwork', () => {
  it('exports every file', () => {
    expect([...new Set(files.map(pictureOf))].sort()).toEqual(Object.keys(pictures).sort());
  });

  it.each(files)('states the size of %s', (file) => {
    const [width, height] = pixelSize(file);
    const stated = pictures[pictureOf(file)];
    if (!stated) throw new Error(`${file} is not exported`);
    const density = Math.round(width / stated.width);
    expect([stated.width * density, stated.height * density]).toEqual([width, height]);
    // The plain grain is the one file at a single pixel to the point; its "@2x" is the sharp one.
    expect(density).toBeGreaterThanOrEqual(/^grain-\w+\.png$/.test(file) ? 1 : 2);
    const named = /@(\d)x/.exec(file)?.[1];
    if (named) expect(density).toBe(Number(named));
  });

  // iOS measures fixed edges at the density in the file's name.
  it.each(Object.keys(pictures).filter((name) => 'fixedEdges' in pictures[name]!))(
    'has %s at a stated density, to stretch on iOS',
    (name) => {
      expect(files).toContain(`${name}@3x.png`);
    },
  );

  it('stays under 1.5 MB', () => {
    const bytes = files.reduce((sum, file) => sum + statSync(join(__dirname, file)).size, 0);
    expect(bytes).toBeLessThan(1_500_000);
  });
});
