import type { IGeneratedPuzzle } from "@/lib/puzzles";

type TBoardIdInput = Pick<IGeneratedPuzzle, "puzzle" | "solution" | "difficulty"> &
  Partial<Pick<IGeneratedPuzzle, "mode">>;

export default function getBoardId({ puzzle, solution, difficulty, mode }: TBoardIdInput) {
  const difficulties = ["easy", "medium", "hard", "expert"];
  const prefix = mode === "killer" ? "k" : "";
  return `${prefix}${difficulties.indexOf(difficulty)}${puzzle.replace(/-/g, "0")}${solution}`;
}
