import { analyze, isUniqueSolution } from "sudoku-core";
import { describe, expect, it } from "vitest";
import { CLASSIC_LEVELS, generateClassic, type TDifficultyName } from "./classic";

const toBoard = (puzzle: string) => [...puzzle].map((c) => (c === "-" ? null : Number(c)));

describe("generateClassic", () => {
  it.each(Object.keys(CLASSIC_LEVELS) as TDifficultyName[])(
    "%s puzzles have exactly one solution at the mapped level",
    (difficulty) => {
      const { puzzle, solution } = generateClassic(difficulty, 42);
      const board = toBoard(puzzle);
      expect(puzzle).toMatch(/^[1-9-]{81}$/);
      expect(solution).toMatch(/^[1-9]{81}$/);
      expect(isUniqueSolution(board)).toBe(true);
      expect(analyze(board).difficulty).toBe(CLASSIC_LEVELS[difficulty]);
      [...puzzle].forEach((c, i) => {
        if (c !== "-") expect(c).toBe(solution[i]);
      });
    },
  );

  it("is reproducible with a seed", () => {
    expect(generateClassic("medium", 7)).toEqual(generateClassic("medium", 7));
  });
});
