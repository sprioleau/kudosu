import {
  generateClassic,
  type IGeneratedPuzzle,
  type TDifficultyName,
  type TGameMode,
} from "./classic";
import { generateKiller } from "./killer";

export interface IPuzzleRequest {
  mode?: TGameMode;
  difficulty: TDifficultyName;
  seed?: number;
}

/** Runs the generator directly. Used by the worker, and as a fallback where workers aren't available. */
export function generatePuzzleSync({
  mode = "classic",
  difficulty,
  seed,
}: IPuzzleRequest): IGeneratedPuzzle {
  return mode === "killer" ? generateKiller(difficulty, seed) : generateClassic(difficulty, seed);
}
