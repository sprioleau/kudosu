import puzzlesByDay from "@/constants/puzzlesByDay.json";

const PUZZLE_LENGTH = 81;

/** Splits one of the bundled daily puzzles into the puzzle/solution strings the app works with. */
export function getFixturePuzzle(dayOfYear = 1) {
  const encoded = (puzzlesByDay as Record<string, string>)[String(dayOfYear)];
  const puzzle = encoded.slice(1, PUZZLE_LENGTH + 1).replace(/0/g, "-");
  const solution = encoded.slice(PUZZLE_LENGTH + 1);
  return { puzzle, solution };
}
