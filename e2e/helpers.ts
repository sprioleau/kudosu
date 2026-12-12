import { expect, type Page } from "@playwright/test";

export interface StoredCell {
  key: number;
  row: number;
  col: number;
  isGiven: boolean;
  isCorrect?: boolean;
  value?: number;
  correctValue: number;
  notes: number[];
}

/** Reads the persisted Zustand game state the app writes to localStorage. */
export async function getGameState(page: Page) {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem("current_game_state");
    return raw ? JSON.parse(raw).state : null;
  });
}

export async function getBoard(page: Page): Promise<StoredCell[]> {
  const state = await getGameState(page);
  return Object.values(state.board as Record<string, StoredCell>).sort((a, b) => a.key - b.key);
}

export const cellButton = (page: Page, key: number) =>
  page.locator(".board__cells .cell__button").nth(key - 1);

export const numberButton = (page: Page, value: number) =>
  page.locator(".number-select__button", { hasText: String(value) });

export const actionButton = (page: Page, label: "Undo" | "Erase" | "Notes" | "Hint") =>
  page.locator(".action-toolbar__button", { hasText: label });

export async function startNewGame(
  page: Page,
  difficulty = "Easy",
  mode: "Classic" | "Killer" = "Classic",
) {
  await page.goto("/");
  await page.getByRole("button", { name: "New Game" }).click();
  await expect(page.getByRole("heading", { name: "New Game" })).toBeVisible();
  await page.getByRole("button", { name: mode, exact: true }).click();
  await page.getByRole("button", { name: difficulty, exact: true }).click();
  await expect(page).toHaveURL(/\/game$/, { timeout: 15_000 });
  await expect(page.locator(".board__cells .cell")).toHaveCount(81);
}

export async function firstEmptyCell(page: Page) {
  const board = await getBoard(page);
  const cell = board.find((c) => !c.isGiven && c.value == null);
  if (!cell) throw new Error("No empty cell found");
  return cell;
}

export const wrongValueFor = (cell: StoredCell) => (cell.correctValue % 9) + 1;
