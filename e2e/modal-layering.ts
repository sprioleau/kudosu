import { expect, type Page } from "@playwright/test";

/**
 * Asserts nothing paints over the open modal: every sampled point inside it hits the modal itself.
 * Decorations such as cage outlines use pointer-events: none, which hit-testing skips, so this
 * turns pointer events back on everywhere while it samples. The win confetti canvas is meant to
 * fall over everything, so it is hidden for the check.
 */
export async function expectModalOnTop(page: Page) {
  const covered = await page.evaluate(() => {
    const probe = document.createElement("style");
    probe.textContent =
      "* { pointer-events: auto !important; } canvas { display: none !important; }";
    document.head.append(probe);
    const content = document.querySelector(".modal__content");
    if (!content) return ["no modal"];
    const r = content.getBoundingClientRect();
    const bad: string[] = [];
    for (let px = r.left + 2; px < r.right - 2; px += 3) {
      for (let py = r.top + 2; py < r.bottom - 2; py += 3) {
        const el = document.elementFromPoint(px, py);
        if (el && !content.contains(el))
          bad.push(`${el.tagName.toLowerCase()}.${String(el.className)}`);
      }
    }
    probe.remove();
    // One entry per kind of element that shows through, with how many sample points it covered.
    const counts = new Map<string, number>();
    for (const name of bad) counts.set(name, (counts.get(name) ?? 0) + 1);
    return [...counts].map(([name, n]) => `${name} (${n})`);
  });
  expect(covered).toEqual([]);
}
