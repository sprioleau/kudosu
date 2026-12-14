import dayjs from "dayjs";
import localforage from "localforage";
import { MINIMUM_PROGRESS_PERCENTAGE, SUDOKU_PUZZLE_SIZE } from "@/constants";
import type { IInitialState } from "@/store";

/** Progress (0-100) keyed by `getDailyProgressKey`. */
export type TProgressMap = Record<string, number>;

export function getDailyProgressKey(year: number, dayOfYear: number) {
  return `${year}-${dayOfYear}`;
}

export default async function getGameProgressByDayOfYear(callback: (data: TProgressMap) => void) {
  const gameProgressByDayOfYearMap: TProgressMap = {};

  await localforage.iterate((gameState: IInitialState) => {
    if (!gameState?.dailyChallengeData?.dayOfYear) return;

    const { dailyChallengeData, elapsedTimeSeconds, remainingNumberOptions, result } = gameState;

    const numbersSolved = SUDOKU_PUZZLE_SIZE - (remainingNumberOptions?.length ?? 0);
    const percentComplete = (100 * numbersSolved) / SUDOKU_PUZZLE_SIZE;

    const progress =
      percentComplete > 0 || (!result && elapsedTimeSeconds > 0)
        ? Math.max(percentComplete, MINIMUM_PROGRESS_PERCENTAGE)
        : 0;

    // Saves from before years were tracked count as the current year's.
    const key = getDailyProgressKey(
      dailyChallengeData.year ?? dayjs().year(),
      dailyChallengeData.dayOfYear,
    );
    gameProgressByDayOfYearMap[key] = Math.max(gameProgressByDayOfYearMap[key] ?? 0, progress);
  });

  return callback(gameProgressByDayOfYearMap);
}
