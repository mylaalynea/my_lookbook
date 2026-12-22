import type { EdgeInsets } from 'react-native-safe-area-context';

import { brush } from '../../assets/ui';

/** The window the approved drawings are for. Pages are pre-rendered at this height. */
export const DRAWN_HEIGHT = 852;

/** The tallest iPhone. In a taller window a short page ends here, not at the window's foot. */
const TALLEST_PAGE = 956;

/** Below this the margins stop shrinking. */
const SHORTEST_DRAWN = 600;

/** Between the page's content and the footer. */
export const ABOVE_FOOTER = 16;

/** How a screen divides its window's height. */
export function screenRoom(windowHeight: number, insets: Pick<EdgeInsets, 'top' | 'bottom'>) {
  const spare = clamp((windowHeight - SHORTEST_DRAWN) / (DRAWN_HEIGHT - SHORTEST_DRAWN), 0, 1);
  // The drawings leave 56 for the status bar, which the web lacks: a short window can do with less.
  const top = Math.max(insets.top, Math.round(22 + 34 * spare));
  const footerMargin = Math.max(insets.bottom, Math.round(12 + 18 * spare));
  const pageHeight = Math.min(windowHeight, TALLEST_PAGE);
  return {
    top,
    footerMargin,
    /** Left empty under the footer, unless the content needs it. */
    belowPage: windowHeight - pageHeight,
    /** For what is between the top margin and a footer of one `BrushButton`. */
    content: pageHeight - top - ABOVE_FOOTER - brush.height - footerMargin,
  };
}

export function clamp(value: number, least: number, most: number): number {
  return Math.min(most, Math.max(least, value));
}
