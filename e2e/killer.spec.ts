import { expect, test } from "@playwright/test";
import { cellButton, getBoard, getGameState, numberButton, startNewGame } from "./helpers";
import { expectModalOnTop } from "./modal-layering";

interface Cage {
  cells: number[];
  sum: number;
}

test.describe("killer sudoku", () => {
  for (const difficulty of ["Easy", "Expert"]) {
    test(`${difficulty} draws every cage with its sum`, async ({ page }) => {
      await startNewGame(page, difficulty, "Killer");
      await expect(page.locator(".game-info__difficulty")).toHaveText(`Killer: ${difficulty}`);

      const { cages, mode } = (await getGameState(page)) as { cages: Cage[]; mode: string };
      expect(mode).toBe("killer");
      expect(cages.reduce((total, c) => total + c.sum, 0)).toBe(405);

      const sums = page.getByTestId("cage-sum");
      await expect(sums).toHaveCount(cages.length);
      await expect(page.locator(".cell__cage")).toHaveCount(81);

      // Each cage's sum sits in its top-left cell.
      for (const cage of cages.slice(0, 5)) {
        const topLeft = Math.min(...cage.cells);
        await expect(page.locator(".board__cells .cell").nth(topLeft)).toContainText(
          String(cage.sum),
        );
      }
    });
  }

  test("plays a Killer game to a win", async ({ page }) => {
    await startNewGame(page, "Medium", "Killer");
    const board = await getBoard(page);
    for (const cell of board.filter((c) => !c.isGiven)) {
      await cellButton(page, cell.key).click();
      await page.keyboard.press(String(cell.correctValue));
    }
    await expect(page.getByRole("heading", { name: "You Win!" })).toBeVisible();
    await expectModalOnTop(page);
  });

  test("the pause screen sits above the cages", async ({ page }) => {
    await startNewGame(page, "Expert", "Killer");
    await page.locator(".game-info__pause-button").click();
    await expect(page.getByRole("heading", { name: "Game is paused" })).toBeVisible();
    await expectModalOnTop(page);
  });

  test("a wrong number in Killer counts as a mistake", async ({ page }) => {
    await startNewGame(page, "Easy", "Killer");
    const cell = (await getBoard(page)).find((c) => !c.isGiven);
    if (!cell) throw new Error("no empty cell");
    await cellButton(page, cell.key).click();
    await numberButton(page, (cell.correctValue % 9) + 1).click();
    await expect(page.locator(".game-info__attempts")).toHaveText("Mistakes: 1/3");
  });

  test("a Killer game keeps its cages after a reload and Continue", async ({ page }) => {
    await startNewGame(page, "Hard", "Killer");
    const before = (await getGameState(page)).cages as Cage[];
    await page.waitForTimeout(1500);
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Continue Game/ })).toContainText("Killer Hard");
    await page.getByRole("button", { name: /Continue Game/ }).click();
    await expect(page.getByTestId("cage-sum")).toHaveCount(before.length);
  });

  test("the picker remembers the last mode, and classic games have no cages", async ({ page }) => {
    await startNewGame(page, "Easy", "Killer");
    await page.goto("/");
    await page.getByRole("button", { name: "New Game" }).click();
    await expect(page.getByRole("button", { name: "Killer", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "Classic", exact: true }).click();
    await page.getByRole("button", { name: "Easy", exact: true }).click();
    await expect(page).toHaveURL(/\/game$/);
    await expect(page.locator(".game-info__difficulty")).toHaveText("Difficulty: Easy");
    await expect(page.getByTestId("cage-sum")).toHaveCount(0);
  });
});
