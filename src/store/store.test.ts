import { beforeEach, describe, expect, it, vi } from "vitest";
import { EAction } from "@/components/ActionToolbar";
import useGameStore, { EDifficulty, EGameResult, HINTS_ALLOWED } from "@/store";
import useSettingsStore from "@/store/settings";
import { getFixturePuzzle } from "@/test/fixtures";
import type { IPuzzleCell } from "@/utils/getBoard";

vi.mock("@/lib/puzzles", () => ({
  generatePuzzle: async ({
    difficulty,
    mode = "classic",
  }: {
    difficulty: string;
    mode?: string;
  }) => ({
    ...getFixturePuzzle(),
    difficulty,
    mode,
    cages: mode === "killer" ? [{ cells: [...Array(81).keys()], sum: 405 }] : undefined,
  }),
}));

const state = () => useGameStore.getState();
const emptyCells = () =>
  Object.values(state().board ?? {})
    .filter((c) => !c.isGiven && c.value == null)
    .sort((a, b) => a.key - b.key);
const wrongValue = (cell: IPuzzleCell) => (cell.correctValue % 9) + 1;

function enter(cell: IPuzzleCell, value: number) {
  state().selectCell(state().board?.[cell.key]);
  state().selectNumberOption(value);
}

describe("game store", () => {
  beforeEach(async () => {
    useSettingsStore.getState().resetSettings();
    state().resetGame();
    await state().createBoard({ difficulty: EDifficulty.easy });
  });

  it("creates a board and selects the first empty cell", () => {
    expect(state().board).toBeDefined();
    expect(state().difficulty).toBe(EDifficulty.easy);
    expect(state().selectedCell).toEqual(emptyCells()[0]);
    expect(state().mistakes).toEqual([0, 3]);
    expect(state().hintsRemaining).toBe(HINTS_ALLOWED);
  });

  it("keeps counting mistakes without ending the game when the mistake limit is off", () => {
    useSettingsStore.getState().setSetting("mistakeLimit", false);
    for (const cell of emptyCells().slice(0, 5)) enter(cell, wrongValue(cell));
    expect(state().mistakes[0]).toBe(5);
    expect(state().result).toBeUndefined();
    expect(state().isPaused).toBe(false);
  });

  it("accepts a correct number without counting a mistake", () => {
    const [cell] = emptyCells();
    enter(cell, cell.correctValue);
    expect(state().board?.[cell.key]).toMatchObject({ value: cell.correctValue, isCorrect: true });
    expect(state().mistakes[0]).toBe(0);
  });

  it("counts a wrong number as a mistake and loses after three", () => {
    const cells = emptyCells().slice(0, 3);
    enter(cells[0], wrongValue(cells[0]));
    expect(state().mistakes[0]).toBe(1);
    expect(state().board?.[cells[0].key].isCorrect).toBe(false);
    enter(cells[1], wrongValue(cells[1]));
    enter(cells[2], wrongValue(cells[2]));
    expect(state().result).toBe(EGameResult.Lose);
    expect(state().isPaused).toBe(true);
  });

  it("ignores input on given cells", () => {
    const given = Object.values(state().board ?? {}).find((c) => c.isGiven);
    if (!given) throw new Error("no given cell");
    enter(given, wrongValue(given));
    expect(state().board?.[given.key].value).toBe(given.value);
    expect(state().mistakes[0]).toBe(0);
  });

  it("toggles notes in notes mode", () => {
    const [cell] = emptyCells();
    state().selectAction(EAction.Notes);
    expect(state().notesModeActive).toBe(true);
    enter(cell, 4);
    enter(cell, 6);
    expect(state().board?.[cell.key].notes).toEqual([4, 6]);
    enter(cell, 4);
    expect(state().board?.[cell.key].notes).toEqual([6]);
    expect(state().mistakes[0]).toBe(0);
  });

  it("undoes the last wrong move", () => {
    const [cell] = emptyCells();
    enter(cell, wrongValue(cell));
    state().selectAction(EAction.Undo);
    expect(state().board?.[cell.key].value).toBeUndefined();
  });

  it("erases a wrong move", () => {
    const [cell] = emptyCells();
    enter(cell, wrongValue(cell));
    state().selectAction(EAction.Erase);
    expect(state().board?.[cell.key].value).toBeUndefined();
  });

  it("uses a hint to fill the selected cell", () => {
    const [cell] = emptyCells();
    state().selectCell(cell);
    state().selectAction(EAction.Hint);
    expect(state().board?.[cell.key]).toMatchObject({ value: cell.correctValue, isCorrect: true });
    expect(state().hintsRemaining).toBe(HINTS_ALLOWED - 1);
  });

  it("stops giving hints once they run out", () => {
    const emptyBefore = emptyCells().length;
    for (let i = 0; i < HINTS_ALLOWED + 1; i++) {
      state().selectCell(emptyCells()[0]);
      state().selectAction(EAction.Hint);
    }
    expect(state().hintsRemaining).toBe(0);
    expect(emptyCells()).toHaveLength(emptyBefore - HINTS_ALLOWED);
  });

  it("wins once every cell is correct", () => {
    for (const cell of emptyCells()) enter(cell, cell.correctValue);
    expect(state().result).toBe(EGameResult.Win);
    expect(state().isPaused).toBe(true);
    expect(state().selectedCell).toBeUndefined();
  });

  it("pauses and resumes, restoring the selected cell", () => {
    const selected = state().selectedCell;
    state().pauseGame();
    expect(state()).toMatchObject({ isPaused: true, selectedCell: undefined });
    state().resumeGame();
    expect(state()).toMatchObject({ isPaused: false, selectedCell: selected });
  });

  it("moves the selection with the arrow directions and stops at the edges", () => {
    state().selectCell(state().board?.[1]);
    state().navigateToNextCell("Right");
    expect(state().selectedCell?.key).toBe(2);
    state().navigateToNextCell("Down");
    expect(state().selectedCell?.key).toBe(11);
    state().navigateToNextCell("Up");
    state().navigateToNextCell("Up");
    expect(state().selectedCell?.key).toBe(2);
  });

  it("loads a daily challenge from the bundled puzzles", async () => {
    await state().createBoardFromDayOfYear({ dayOfYear: 1 });
    expect(state().dailyChallengeData).toEqual({
      dayOfYear: 1,
      year: new Date().getFullYear(),
      hasSolved: false,
    });
    expect(Object.keys(state().board ?? {})).toHaveLength(81);
  });

  it("persists state to localStorage", () => {
    const [cell] = emptyCells();
    enter(cell, cell.correctValue);
    const persisted = JSON.parse(window.localStorage.getItem("current_game_state") ?? "{}");
    expect(persisted.state.board[cell.key].value).toBe(cell.correctValue);
  });

  it("starts a Killer game with its cages and goes back to classic for the next game", async () => {
    await state().createBoard({ mode: "killer", difficulty: EDifficulty.hard });
    expect(state().mode).toBe("killer");
    expect(state().cages).toHaveLength(1);
    expect(state().boardId?.startsWith("k")).toBe(true);
    await state().createBoard({ difficulty: EDifficulty.hard });
    expect(state().mode).toBe("classic");
    expect(state().cages).toBeUndefined();
  });

  it("loads daily challenges as classic games even after a Killer game", async () => {
    await state().createBoard({ mode: "killer", difficulty: EDifficulty.easy });
    await state().createBoardFromDayOfYear({ dayOfYear: 2 });
    expect(state().mode).toBe("classic");
    expect(state().cages).toBeUndefined();
  });
});
