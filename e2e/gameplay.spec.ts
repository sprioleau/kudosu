import { expect, test } from "@playwright/test";
import {
  actionButton,
  cellButton,
  firstEmptyCell,
  getBoard,
  getGameState,
  numberButton,
  startNewGame,
  wrongValueFor,
} from "./helpers";
import { expectModalOnTop } from "./modal-layering";

test.describe("gameplay", () => {
  test.beforeEach(async ({ page }) => {
    await startNewGame(page);
  });

  test("shows game info for a new easy game", async ({ page }) => {
    await expect(page.locator(".game-info__difficulty")).toHaveText("Difficulty: Easy");
    await expect(page.locator(".game-info__attempts")).toHaveText("Mistakes: 0/3");
    await expect(page.locator(".game-info__time")).toContainText("Time:");
  });

  test("given cells match the stored puzzle", async ({ page }) => {
    const board = await getBoard(page);
    for (const cell of board.filter((c) => c.isGiven).slice(0, 10)) {
      await expect(cellButton(page, cell.key)).toHaveText(String(cell.value));
    }
  });

  test("entering the correct number fills the cell", async ({ page }) => {
    const cell = await firstEmptyCell(page);
    await cellButton(page, cell.key).click();
    await numberButton(page, cell.correctValue).click();
    await expect(cellButton(page, cell.key)).toHaveText(String(cell.correctValue));
    await expect(cellButton(page, cell.key)).toHaveClass(/correct/);
    await expect(page.locator(".game-info__attempts")).toHaveText("Mistakes: 0/3");
  });

  test("a wrong number counts as a mistake and can be undone", async ({ page }) => {
    const cell = await firstEmptyCell(page);
    await cellButton(page, cell.key).click();
    await numberButton(page, wrongValueFor(cell)).click();
    await expect(cellButton(page, cell.key)).toHaveAttribute("data-value-incorrect", "true");
    await expect(page.locator(".game-info__attempts")).toHaveText("Mistakes: 1/3");

    await actionButton(page, "Undo").click();
    await expect(cellButton(page, cell.key)).not.toHaveAttribute("data-value-incorrect", "true");
    await expect(cellButton(page, cell.key).locator(".cell__notes")).toBeVisible();
    expect((await getBoard(page))[cell.key - 1].value).toBeUndefined();
  });

  test("a wrong number can be erased", async ({ page }) => {
    const cell = await firstEmptyCell(page);
    await cellButton(page, cell.key).click();
    await numberButton(page, wrongValueFor(cell)).click();
    await expect(actionButton(page, "Erase")).toBeEnabled();
    await actionButton(page, "Erase").click();
    await expect(cellButton(page, cell.key)).not.toHaveAttribute("data-value-incorrect", "true");
    await expect(cellButton(page, cell.key).locator(".cell__notes")).toBeVisible();
  });

  test("notes mode adds and removes notes", async ({ page }) => {
    const cell = await firstEmptyCell(page);
    await cellButton(page, cell.key).click();
    await actionButton(page, "Notes").click();
    await numberButton(page, 3).click();
    await numberButton(page, 7).click();
    const visibleNotes = cellButton(page, cell.key).locator('.cell__note[data-is-visible="true"]');
    await expect(visibleNotes).toHaveText(["3", "7"]);
    await numberButton(page, 3).click();
    await expect(visibleNotes).toHaveText(["7"]);
    await expect(page.locator(".game-info__attempts")).toHaveText("Mistakes: 0/3");
  });

  test("hint fills the selected cell and uses up hints", async ({ page }) => {
    for (let used = 1; used <= 3; used++) {
      const cell = await firstEmptyCell(page);
      await cellButton(page, cell.key).click();
      await actionButton(page, "Hint").click();
      await expect(cellButton(page, cell.key)).toHaveText(String(cell.correctValue));
      expect((await getGameState(page)).hintsRemaining).toBe(3 - used);
    }
    await expect(actionButton(page, "Hint")).toBeDisabled();
  });

  test("keyboard: arrows move the selection and digits fill cells", async ({ page }) => {
    const cell = await firstEmptyCell(page);
    await cellButton(page, cell.key).click();
    await page.keyboard.press(String(cell.correctValue));
    await expect(cellButton(page, cell.key)).toHaveText(String(cell.correctValue));

    const target = cell.col < 9 ? cell.key + 1 : cell.key - 1;
    await page.keyboard.press(cell.col < 9 ? "ArrowRight" : "ArrowLeft");
    await expect(cellButton(page, target)).toHaveClass(/selected/);
    await expect(cellButton(page, target)).toBeFocused();
  });

  test("pausing hides the board and resuming restores it", async ({ page }) => {
    await page.locator(".game-info__pause-button").click();
    await expect(page.getByRole("heading", { name: "Game is paused" })).toBeVisible();
    await page.getByRole("button", { name: "Resume" }).click();
    await expect(page.getByRole("heading", { name: "Game is paused" })).toBeHidden();
  });

  test("three mistakes loses the game", async ({ page }) => {
    const board = await getBoard(page);
    const empties = board.filter((c) => !c.isGiven).slice(0, 3);
    for (const cell of empties) {
      await cellButton(page, cell.key).click();
      await numberButton(page, wrongValueFor(cell)).click();
    }
    await expect(page.getByRole("heading", { name: "You Lose!" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start New Game" })).toBeVisible();
  });

  test("filling every cell correctly wins the game", async ({ page }) => {
    const board = await getBoard(page);
    for (const cell of board.filter((c) => !c.isGiven)) {
      await cellButton(page, cell.key).click();
      await page.keyboard.press(String(cell.correctValue));
    }
    await expect(page.getByRole("heading", { name: "You Win!" })).toBeVisible();
    await expectModalOnTop(page);
    await page.getByRole("button", { name: "Start New Game" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("progress survives a reload and can be continued from home", async ({ page }) => {
    const cell = await firstEmptyCell(page);
    await cellButton(page, cell.key).click();
    await numberButton(page, cell.correctValue).click();
    // Let the timer tick so the Continue button appears.
    await page.waitForTimeout(1500);
    await page.goto("/");
    await page.getByRole("button", { name: /Continue Game/ }).click();
    await expect(page).toHaveURL(/\/game$/);
    await expect(cellButton(page, cell.key)).toHaveText(String(cell.correctValue));
  });
});
