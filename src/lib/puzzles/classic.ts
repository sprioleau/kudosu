import { type Difficulty as CoreDifficulty, generate, getUniqueSolution } from "sudoku-core";

export type TDifficultyName = "easy" | "medium" | "hard" | "expert";

export interface IGeneratedPuzzle {
  /** 81 characters, digits for givens and "-" for empty cells. */
  puzzle: string;
  /** 81 digits. */
  solution: string;
  difficulty: TDifficultyName;
}

/**
 * Kudosu's four difficulties mapped onto sudoku-core's technique-based levels.
 * Every level is guaranteed a single solution that can be reached by logic alone.
 */
export const CLASSIC_LEVELS: Record<TDifficultyName, CoreDifficulty> = {
  easy: "L2", // hidden singles
  medium: "L4", // naked singles and pointing pairs
  hard: "L6", // pairs, triples and X-Wings
  expert: "L8", // wings, colouring and unique rectangles
};

export const toPuzzleString = (board: (number | null)[]) =>
  board.map((value) => (value == null ? "-" : String(value))).join("");

export function generateClassic(difficulty: TDifficultyName, seed?: number): IGeneratedPuzzle {
  const board = generate(CLASSIC_LEVELS[difficulty], seed === undefined ? undefined : { seed });
  const solution = getUniqueSolution(board);
  if (!solution) throw new Error("sudoku-core returned a puzzle without a unique solution");
  return { puzzle: toPuzzleString(board), solution: solution.join(""), difficulty };
}
