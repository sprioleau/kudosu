import { describe, expect, it } from "vitest";
import { getFixturePuzzle } from "@/test/fixtures";
import {
  checkGameIsWon,
  formatTime,
  getBoard,
  getBoardId,
  getBoardRegion,
  getCellButtonClasses,
  getIsTruthyEqual,
  getMatchingCells,
  getNumberOptions,
  getRemainingOptions,
  toTitleCase,
} from "@/utils";

const { puzzle, solution } = getFixturePuzzle();

describe("getBoard", () => {
  const board = getBoard(puzzle, solution);

  it("creates 81 cells keyed 1 to 81", () => {
    expect(Object.keys(board)).toHaveLength(81);
    expect(board[1]).toMatchObject({ key: 1, row: 1, col: 1, region: 1 });
    expect(board[81]).toMatchObject({ key: 81, row: 9, col: 9, region: 9 });
  });

  it("marks given cells and keeps the correct value for every cell", () => {
    Object.values(board).forEach((cell, index) => {
      expect(cell.isGiven).toBe(puzzle[index] !== "-");
      expect(cell.value).toBe(cell.isGiven ? Number(puzzle[index]) : undefined);
      expect(cell.correctValue).toBe(Number(solution[index]));
      expect(cell.notes).toEqual([]);
    });
  });
});

describe("getBoardRegion", () => {
  it.each([
    [1, 1],
    [12, 1],
    [4, 2],
    [27, 3],
    [41, 5],
    [55, 7],
    [81, 9],
  ])("cell %i is in region %i", (place, region) => {
    expect(getBoardRegion(place)).toBe(region);
  });

  it("returns 0 for a cell outside the board", () => {
    expect(getBoardRegion(82)).toBe(0);
  });
});

describe("checkGameIsWon", () => {
  it("is false for a new puzzle and true for a solved one", () => {
    expect(checkGameIsWon(getBoard(puzzle, solution))).toBe(false);
    expect(checkGameIsWon(getBoard(solution, solution))).toBe(true);
  });
});

describe("getRemainingOptions", () => {
  it("drops numbers that are already placed nine times", () => {
    expect(getRemainingOptions(getBoard(solution, solution))).toEqual([]);
    const board = getBoard(solution, solution);
    board[1] = { ...board[1], value: undefined };
    expect(getRemainingOptions(board)).toEqual([board[1].correctValue]);
  });

  it("keeps digits that are not on the board yet", () => {
    const withoutTwos = getBoard(solution.replace(/2/g, "-"), solution);
    expect(getRemainingOptions(withoutTwos)).toEqual([2]);
    expect(getRemainingOptions(getBoard(puzzle, solution))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe("getMatchingCells", () => {
  it("removes a placed number from notes in the same row", () => {
    const board = getBoard(puzzle, solution);
    const target = board[1];
    board[2] = { ...board[2], notes: [3, 5] };
    const matches = getMatchingCells(target, 5, board, "row");
    expect(Object.keys(matches)).toHaveLength(9);
    expect(matches[2].notes).toEqual([3]);
  });
});

describe("getBoardId", () => {
  it("encodes difficulty, puzzle and solution", () => {
    expect(getBoardId({ puzzle, solution, difficulty: "hard" })).toBe(
      `2${puzzle.replace(/-/g, "0")}${solution}`,
    );
  });
});

describe("getCellButtonClasses", () => {
  const board = getBoard(puzzle, solution);
  const empty = Object.values(board).find((c) => !c.isGiven);
  if (!empty) throw new Error("fixture has no empty cell");

  it("returns the base class when nothing is selected", () => {
    expect(getCellButtonClasses({ cell: empty, selectedCell: undefined })).toBe("cell__button");
  });

  it("marks the selected, correct and incorrect cells", () => {
    expect(getCellButtonClasses({ cell: empty, selectedCell: empty })).toBe(
      "cell__button selected",
    );
    const correct = { ...empty, value: empty.correctValue, isCorrect: true };
    expect(getCellButtonClasses({ cell: correct, selectedCell: correct })).toBe(
      "cell__button selected correct",
    );
    const wrong = { ...empty, value: (empty.correctValue % 9) + 1, isCorrect: false };
    expect(getCellButtonClasses({ cell: wrong, selectedCell: wrong })).toBe(
      "cell__button selected incorrect",
    );
  });
});

describe("small helpers", () => {
  it("formats elapsed seconds as m:ss", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(9)).toBe("0:09");
    expect(formatTime(75)).toBe("1:15");
    expect(formatTime(3600)).toBe("60:00");
  });

  it("title-cases difficulties", () => {
    expect(toTitleCase("expert")).toBe("Expert");
    expect(toTitleCase("MEDIUM")).toBe("Medium");
  });

  it("lists number options 1 to 9", () => {
    expect(getNumberOptions()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(getNumberOptions(4)).toEqual([1, 2, 3, 4]);
  });

  it("compares values only when both are set", () => {
    expect(getIsTruthyEqual(3, 3)).toBe(true);
    expect(getIsTruthyEqual(3, 4)).toBe(false);
    expect(getIsTruthyEqual(undefined, undefined)).toBeFalsy();
  });
});
