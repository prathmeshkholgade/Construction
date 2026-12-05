import { expect } from '@playwright/test';

/** The sizes that every page is checked at. Pass the height of its Figma frame first. */
export const sizes = (frameHeight) => [
  [1440, frameHeight],
  [1366, 768],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [375, 812],
];

/**
 * Never scrolls sideways, scrolls down only if allowed, and looks like the stored screenshot.
 * mask: locators of values that change from run to run, such as an ID or a date.
 */
export async function checkLook(page, name, [width, height], { canScroll = false, mask } = {}) {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => {
    const { scrollWidth, scrollHeight } = document.documentElement;
    return { x: scrollWidth - window.innerWidth, y: scrollHeight - window.innerHeight };
  });
  expect(overflow.x).toBe(0);
  if (!canScroll) expect(overflow.y).toBe(0);
  await expect(page).toHaveScreenshot(`${name}-${width}.png`, { fullPage: canScroll, mask });
}
