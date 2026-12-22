import { expect, type Page } from '@playwright/test';

interface Box {
  /** Which text node the box belongs to: its own lines never count as overlapping. */
  readonly textNode: number;
  /** Whether it is on a sheet, which covers the page on purpose. */
  readonly onSheet: boolean;
  readonly text: string;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * Scrolls the page to its given half screen, and says whether that is the end. The window keeps its
 * size, because the layout depends on it.
 */
async function scrollTo(page: Page, halfScreen: number): Promise<boolean> {
  return page.evaluate((halfScreen) => {
    let atEnd = true;
    for (const box of document.querySelectorAll('*')) {
      if (!/auto|scroll/.test(getComputedStyle(box).overflowY)) continue;
      const wanted = (halfScreen * box.clientHeight) / 2;
      box.scrollTop = wanted;
      if (wanted < box.scrollHeight - box.clientHeight) atEnd = false;
    }
    return atEnd;
  }, halfScreen);
}

/** Layout faults on the page as it is drawn and scrolled now; empty when it fits. */
async function layoutFaults(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const faults: string[] = [];
    const width = window.innerWidth;
    if (document.documentElement.scrollWidth > width) {
      faults.push(`page is ${document.documentElement.scrollWidth}px wide on a ${width}px screen`);
    }
    const scrollerOf = (element: Element | null): Element | null => {
      for (let box = element; box; box = box.parentElement) {
        if (
          /auto|scroll/.test(getComputedStyle(box).overflowY) &&
          box.scrollHeight > box.clientHeight
        ) {
          return box;
        }
      }
      return null;
    };
    const boxes: Box[] = [];
    let textNodes = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim();
      const parent = node.parentElement;
      if (!text || !parent || parent.closest('[aria-hidden="true"]')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.left < 0 || r.right > width + 0.5) faults.push(`"${text}" runs off the side`);
      // What is scrolled out of view, wholly or in part, is checked at another scroll position.
      const scroller = scrollerOf(parent);
      const view = scroller?.getBoundingClientRect();
      if (view && (r.top < view.top || r.bottom > view.bottom)) continue;
      // A long label the person wrote ends in "…" after its last line; the lines after that don't show.
      const cutsLines = getComputedStyle(parent).webkitLineClamp !== 'none';
      const cutAfter = cutsLines ? parent.getBoundingClientRect().bottom : null;
      // One box per line, so a wrapped run of text beside a bold word isn't one big rectangle.
      for (const line of range.getClientRects()) {
        if (cutAfter !== null && (line.top + line.bottom) / 2 >= cutAfter) continue;
        boxes.push({
          textNode: textNodes,
          onSheet: parent.closest('[role="dialog"]') !== null,
          text,
          left: line.left,
          top: line.top,
          right: line.right,
          bottom: line.bottom,
        });
      }
      textNodes++;
      if (r.top < 0 || r.bottom > window.innerHeight + 0.5) {
        faults.push(`"${text}" runs off the screen`);
      }
      if (
        !cutsLines &&
        parent.scrollWidth > parent.clientWidth + 1 &&
        getComputedStyle(parent).overflow !== 'visible'
      ) {
        faults.push(`"${text}" is clipped`);
      }
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!;
        const b = boxes[j]!;
        const overlap =
          a.textNode !== b.textNode &&
          a.onSheet === b.onSheet &&
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        if (overlap) faults.push(`"${a.text}" overlaps "${b.text}"`);
      }
    }
    return faults;
  });
}

/** Waits for the whole page, scrolled parts included, to fit, and fails if it never does. */
export async function expectFits(page: Page): Promise<void> {
  for (let halfScreen = 0, atEnd = false; !atEnd; halfScreen++) {
    atEnd = await scrollTo(page, halfScreen);
    // Repeated, because a sheet slides in from below the screen.
    await expect.poll(() => layoutFaults(page)).toEqual([]);
  }
  await scrollTo(page, 0);
}
