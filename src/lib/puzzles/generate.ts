import { generateClassic, type IGeneratedPuzzle, type TDifficultyName } from "./classic";

export interface IPuzzleRequest {
  difficulty: TDifficultyName;
  seed?: number;
}

/** Runs the generator directly. Used by the worker, and as a fallback where workers aren't available. */
export function generatePuzzleSync(request: IPuzzleRequest): IGeneratedPuzzle {
  return generateClassic(request.difficulty, request.seed);
}
