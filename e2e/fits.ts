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
 * Makes the screen tall enough that nothing scrolls, so text below the fold is checked too and
 * text scrolled under the tab bar doesn't read as overlapping it.
 */
async function showEverything(page: Page): Promise<void> {
  const hidden = await page.evaluate(() =>
    Math.max(
      0,
      ...Array.from(document.querySelectorAll('*'))
        .filter((box) => /auto|scroll/.test(getComputedStyle(box).overflowY))
        .map((box) => box.scrollHeight - box.clientHeight),
    ),
  );
  const size = page.viewportSize();
  if (hidden > 0 && size) await page.setViewportSize({ ...size, height: size.height + hidden });
}

/** Layout faults on the page as it is drawn now; empty when it fits. */
async function layoutFaults(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const faults: string[] = [];
    const width = window.innerWidth;
    if (document.documentElement.scrollWidth > width) {
      faults.push(`page is ${document.documentElement.scrollWidth}px wide on a ${width}px screen`);
    }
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
      // One box per line, so a wrapped run of text beside a bold word isn't one big rectangle.
      for (const line of range.getClientRects()) {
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
      if (r.left < 0 || r.right > width + 0.5 || r.top < 0 || r.bottom > window.innerHeight + 0.5) {
        faults.push(`"${text}" runs off the screen`);
      }
      if (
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
  const size = page.viewportSize();
  await showEverything(page);
  // Repeated, because a sheet slides in from below the screen.
  await expect.poll(() => layoutFaults(page)).toEqual([]);
  if (size) await page.setViewportSize(size);
}
