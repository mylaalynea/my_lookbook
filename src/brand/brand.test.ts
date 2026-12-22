import { describe, expect, it } from '@jest/globals';
import { contrastRatio } from '@reactive/silk-core/theme';

import { type BrandColor, brandColor } from './brand';

/** The approved plan's colors, light then dark, as its table writes them. */
const approved: Partial<Record<BrandColor, readonly [light: string, dark: string]>> = {
  ground: ['#FFFAF8', '#17100E'],
  text: ['#1F1512', '#FFE9E6'],
  headline: ['#2B0B0E', '#FFE9E6'],
  textSecondary: ['#6A5A55', '#CDBAB5'],
  surface: ['#FFFFFF', '#2A1E1B'],
  brush: ['#1F1512', '#F2A5AC'],
  onBrush: ['#FFFAF8', '#1F1512'],
  tag: ['#F8D3D3', '#F2A5AC'],
  tagStitch: ['#C2475A', '#7D3441'],
  cardStitch: ['#E79AA3', '#A85563'],
  accent: ['#8E2A3D', '#F2A5AC'],
  selected: ['#C2475A', '#F2A5AC'],
  print: ['#FFFFFF', '#FFFFFF'],
  whiteTag: ['#FFFAF8', '#FFFAF8'],
  onPaper: ['#1F1512', '#1F1512'],
  veil: ['rgba(43, 11, 14, 0.62)', 'rgba(10, 5, 5, 0.76)'],
  blankPhoto: ['#E9DEDA', '#E9DEDA'],
};

const readable: readonly [text: BrandColor, on: BrandColor][] = [
  ['text', 'ground'],
  ['text', 'surface'],
  ['textSecondary', 'ground'],
  ['textSecondary', 'surface'],
  ['onBrush', 'brush'],
  ['onPaper', 'tag'],
  ['onPaper', 'whiteTag'],
  ['onPaper', 'print'],
];

describe('brand colors', () => {
  it.each(Object.entries(approved))('%s is the approved color', (name, [light, dark]) => {
    const color = name as BrandColor;
    expect([brandColor('light', color), brandColor('dark', color)]).toEqual([
      light.toLowerCase(),
      dark.toLowerCase(),
    ]);
  });

  describe.each(['light', 'dark'] as const)('%s', (scheme) => {
    it.each(readable)('%s is readable on %s', (text, on) => {
      expect(
        contrastRatio(brandColor(scheme, text), brandColor(scheme, on)),
      ).toBeGreaterThanOrEqual(4.5);
    });
  });
});
