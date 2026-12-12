import { expect, test } from "@playwright/test";
import { startNewGame } from "./helpers";

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 },
]) {
  test(`the whole game fits a ${viewport.width}x${viewport.height} desktop window`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await startNewGame(page, "Easy", "Killer");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const pad = await page.locator(".number-select").boundingBox();
    expect(pad).not.toBeNull();
    expect((pad?.y ?? 0) + (pad?.height ?? 0)).toBeLessThanOrEqual(viewport.height);
  });
}
