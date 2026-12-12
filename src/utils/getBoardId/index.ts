import type { IGeneratedPuzzle } from "@/lib/puzzles";

export default function getBoardId({ puzzle, solution, difficulty }: IGeneratedPuzzle) {
  const difficulties = ["easy", "medium", "hard", "expert"];
  return `${difficulties.indexOf(difficulty)}${puzzle.replace(/-/g, "0")}${solution}`;
}
