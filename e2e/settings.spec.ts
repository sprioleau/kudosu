import { expect, test } from "@playwright/test";
import { cellButton, firstEmptyCell, startNewGame, wrongValueFor } from "./helpers";

test.describe("settings", () => {
  test("dark is the default theme, and the choice survives a reload", async ({ page }) => {
    await page.goto("/options/settings");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
    await page.getByText("Light", { exact: true }).click();
    await expect(html).toHaveAttribute("data-theme", "light");
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
    await page.getByText("System", { exact: true }).click();
    await expect(html).not.toHaveAttribute("data-theme");
  });

  test("an old saved 'system' setting moves to the new dark default", async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("settings", JSON.stringify({ state: { theme: "system" }, version: 0 }));
    });
    await page.goto("/options/settings");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  });

  test("hiding the timer leaves a pause button", async ({ page }) => {
    await page.goto("/options/settings");
    await page.getByRole("switch", { name: /Show timer/ }).uncheck();
    await startNewGame(page);
    await expect(page.locator(".game-info__pause-button")).toHaveText(/^Pause/);
  });

  test("turning off the highlights stops the row and matching-number shading", async ({ page }) => {
    await startNewGame(page);
    await cellButton(page, 1).click();
    await expect(page.locator('.cell__button[data-row-selected="true"]')).toHaveCount(9);
    await page.goto("/options/settings");
    await page.getByRole("switch", { name: /Highlight row, column and box/ }).uncheck();
    await page.getByRole("switch", { name: /Highlight matching numbers/ }).uncheck();
    await startNewGame(page);
    await cellButton(page, 1).click();
    await expect(page.locator('.cell__button[data-row-selected="true"]')).toHaveCount(0);
    await expect(page.locator('.cell__button[data-value-selected="true"]')).toHaveCount(0);
  });

  test("with the mistake limit off, three mistakes don't end the game", async ({ page }) => {
    await page.goto("/options/settings");
    await page.getByRole("switch", { name: /Mistake limit/ }).uncheck();
    await startNewGame(page);
    for (let i = 0; i < 3; i++) {
      const cell = await firstEmptyCell(page);
      await cellButton(page, cell.key).click();
      await page.keyboard.press(String(wrongValueFor(cell)));
    }
    await expect(page.locator(".game-info__attempts")).toHaveText("Mistakes: 3");
    await expect(page.getByRole("heading", { name: "You Lose!" })).toBeHidden();
  });

  test("reset progress asks first, then clears the current game", async ({ page }) => {
    await startNewGame(page);
    await page.goto("/options/settings");
    await page.getByRole("button", { name: "Reset progress" }).click();
    await expect(page.getByRole("heading", { name: "Reset progress?" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    expect(await page.evaluate(() => localStorage.getItem("current_game_state"))).not.toBeNull();
    await page.getByRole("button", { name: "Reset progress" }).click();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(page.getByText("were cleared")).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Continue Game/ })).toBeHidden();
  });
});

test.describe("how to play", () => {
  test("steps through every page and ends on the home screen", async ({ page }) => {
    await page.goto("/options/how-to-play");
    await expect(page.getByRole("button", { name: "Back" })).toBeDisabled();
    const titles: string[] = [];
    for (let i = 0; i < 7; i++) {
      titles.push((await page.locator(".how-to-play__title").textContent()) ?? "");
      await expect(page.locator(".mini-board")).toBeVisible();
      if (i < 6) await page.getByRole("button", { name: "Next" }).click();
    }
    expect(titles).toContain("Cages");
    await page.getByRole("button", { name: "Start playing" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("the page dots jump straight to a page", async ({ page }) => {
    await page.goto("/options/how-to-play");
    await page.getByRole("button", { name: /Page 6: Cages/ }).click();
    await expect(page.locator(".how-to-play__title")).toHaveText("Cages");
    await expect(page.locator(".cell__cage-sum")).toHaveCount(4);
  });
});
