import { expect, test } from "@playwright/test";
import { getBoard } from "./helpers";

test("number pad keeps digits that are not on the board yet", async ({ page }) => {
  // The 4 December daily challenge has no 2s among its givens.
  await page.clock.setFixedTime(new Date("2026-12-12T12:00:00"));
  await page.goto("/daily-challenges");
  await page.locator(".daily-challenges-date-button", { hasText: /^4$/ }).click();
  await page.locator(".daily-challenges__play-button").click();
  await expect(page).toHaveURL(/\/game$/);

  const board = await getBoard(page);
  const givenDigits = new Set(board.filter((c) => c.isGiven).map((c) => c.value));
  const missingDigits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !givenDigits.has(n));
  expect(missingDigits.length).toBeGreaterThan(0);

  for (const digit of missingDigits) {
    await expect(
      page.locator(".number-select__option", { hasText: String(digit) }),
    ).toHaveAttribute("data-is-visible", "true");
  }
});
