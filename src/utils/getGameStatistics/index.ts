import dayjs from "dayjs";
import localforage from "localforage";
import type { TGameMode } from "@/lib/puzzles";
import { EGameResult, HINTS_ALLOWED, type IInitialState } from "@/store";

/** A game as it is saved on the device. Older saves miss some fields. */
export type TSavedGame = Partial<
  Pick<
    IInitialState,
    | "mode"
    | "board"
    | "difficulty"
    | "dailyChallengeData"
    | "mistakes"
    | "result"
    | "completedAt"
    | "hintsRemaining"
    | "elapsedTimeSeconds"
  >
>;

/** "all", a difficulty, or "daily". */
export type TStatisticsCategory = "all" | "easy" | "medium" | "hard" | "expert" | "daily";

export interface IStatisticsFilter {
  mode: TGameMode;
  category: TStatisticsCategory;
}

export interface IGameStatistics {
  /** Finished games: won or lost. Games still in progress or left unfinished don't count. */
  gamesPlayed: number;
  gamesWon: number;
  /** Whole percent, or undefined before the first finished game. */
  winRate: number | undefined;
  winsWithNoMistakes: number;
  winsWithNoHints: number;
  bestTimeInSeconds: number | undefined;
  averageTimeInSeconds: number | undefined;
  /** Daily tab: consecutive days solved, ending today or yesterday. Other tabs: consecutive wins. */
  currentStreak: number;
  bestStreak: number;
  inProgress: number;
}

export async function loadSavedGames(): Promise<TSavedGame[]> {
  const games: TSavedGame[] = [];
  await localforage.iterate((value: TSavedGame) => {
    if (value?.board) games.push(value);
  });
  return games;
}

function matchesFilter(game: TSavedGame, { mode, category }: IStatisticsFilter) {
  const gameMode = game.mode ?? "classic";
  if (gameMode !== mode) return false;
  const isDaily = Boolean(game.dailyChallengeData);
  if (category === "all") return true;
  if (category === "daily") return isDaily;
  return !isDaily && game.difficulty === category;
}

/** The calendar day a daily challenge belongs to. Saves without a year count as the current year. */
export function getDailyChallengeDate(
  { dayOfYear, year }: { dayOfYear: number; year?: number },
  now = dayjs(),
) {
  return now
    .year(year ?? now.year())
    .startOf("year")
    .add(dayOfYear - 1, "day");
}

function getDailyStreaks(games: TSavedGame[], now: dayjs.Dayjs) {
  const solvedDays = new Set(
    games
      .flatMap((g) =>
        g.result === EGameResult.Win && g.dailyChallengeData ? [g.dailyChallengeData] : [],
      )
      .map((daily) => getDailyChallengeDate(daily, now).format("YYYY-MM-DD")),
  );
  const sorted = [...solvedDays].sort();

  let bestStreak = 0;
  let run = 0;
  let previous: dayjs.Dayjs | undefined;
  for (const day of sorted) {
    const date = dayjs(day);
    run = previous && date.diff(previous, "day") === 1 ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previous = date;
  }

  // The current streak may end today or, if today isn't solved yet, yesterday.
  let cursor = now.startOf("day");
  if (!solvedDays.has(cursor.format("YYYY-MM-DD"))) cursor = cursor.subtract(1, "day");
  let currentStreak = 0;
  while (solvedDays.has(cursor.format("YYYY-MM-DD"))) {
    currentStreak++;
    cursor = cursor.subtract(1, "day");
  }

  return { currentStreak, bestStreak };
}

function getWinStreaks(finished: TSavedGame[]) {
  // Only games that recorded when they finished can be put in order.
  const ordered = finished
    .filter((g) => g.completedAt)
    .sort((a, b) => (a.completedAt ?? "").localeCompare(b.completedAt ?? ""));

  let bestStreak = 0;
  let run = 0;
  for (const game of ordered) {
    run = game.result === EGameResult.Win ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }
  return { currentStreak: run, bestStreak };
}

export function computeGameStatistics(
  games: TSavedGame[],
  filter: IStatisticsFilter,
  now = dayjs(),
): IGameStatistics {
  const matching = games.filter((g) => matchesFilter(g, filter));
  const finished = matching.filter((g) => g.result);
  const wins = finished.filter((g) => g.result === EGameResult.Win);
  const winTimes = wins.map((g) => g.elapsedTimeSeconds ?? 0);

  const streaks =
    filter.category === "daily" ? getDailyStreaks(matching, now) : getWinStreaks(finished);

  return {
    gamesPlayed: finished.length,
    gamesWon: wins.length,
    winRate: finished.length > 0 ? Math.round((100 * wins.length) / finished.length) : undefined,
    winsWithNoMistakes: wins.filter((g) => (g.mistakes?.[0] ?? 0) === 0).length,
    winsWithNoHints: wins.filter((g) => (g.hintsRemaining ?? HINTS_ALLOWED) === HINTS_ALLOWED)
      .length,
    bestTimeInSeconds: winTimes.length > 0 ? Math.min(...winTimes) : undefined,
    averageTimeInSeconds:
      winTimes.length > 0
        ? Math.round(winTimes.reduce((a, b) => a + b, 0) / winTimes.length)
        : undefined,
    ...streaks,
    inProgress: matching.filter((g) => !g.result && (g.elapsedTimeSeconds ?? 0) > 0).length,
  };
}

export interface IActivityDay {
  /** YYYY-MM-DD */
  date: string;
  finished: number;
  wins: number;
  dailySolved: boolean;
  /** A slot after today, shown empty to keep the grid square. */
  future?: boolean;
}

/** The day a game counts toward: when it finished, or for older dailies, the challenge's own date. */
function getActivityDate(game: TSavedGame, now: dayjs.Dayjs) {
  if (game.completedAt) return dayjs(game.completedAt).format("YYYY-MM-DD");
  if (game.dailyChallengeData && game.result) {
    return getDailyChallengeDate(game.dailyChallengeData, now).format("YYYY-MM-DD");
  }
  return undefined;
}

/** Finished games per day across every mode, for the activity grid. Keyed by YYYY-MM-DD. */
export function getActivityByDay(games: TSavedGame[], now = dayjs()) {
  const days = new Map<string, IActivityDay>();
  for (const game of games) {
    if (!game.result) continue;
    const date = getActivityDate(game, now);
    if (!date) continue;
    const day = days.get(date) ?? { date, finished: 0, wins: 0, dailySolved: false };
    day.finished++;
    if (game.result === EGameResult.Win) {
      day.wins++;
      if (game.dailyChallengeData) day.dailySolved = true;
    }
    days.set(date, day);
  }
  return days;
}

/**
 * The grid's weeks, oldest first: each week is Sunday to Saturday and the last one holds today.
 * Days after today are marked `future`.
 */
export function getActivityWeeks(
  activity: Map<string, IActivityDay>,
  weeks: number,
  now = dayjs(),
) {
  const today = now.startOf("day");
  const start = today.startOf("week").subtract(weeks - 1, "week");
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = start.add(w * 7 + d, "day");
      const key = date.format("YYYY-MM-DD");
      if (date.isAfter(today))
        return { date: key, finished: 0, wins: 0, dailySolved: false, future: true };
      return activity.get(key) ?? { date: key, finished: 0, wins: 0, dailySolved: false };
    }),
  );
}

/** Consecutive days with at least one finished game; the current run may end today or yesterday. */
export function getDayStreaks(activity: Map<string, IActivityDay>, now = dayjs()) {
  const playedDays = [...activity.keys()].sort();
  let bestStreak = 0;
  let run = 0;
  let previous: dayjs.Dayjs | undefined;
  for (const day of playedDays) {
    const date = dayjs(day);
    run = previous && date.diff(previous, "day") === 1 ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previous = date;
  }

  let cursor = now.startOf("day");
  if (!activity.has(cursor.format("YYYY-MM-DD"))) cursor = cursor.subtract(1, "day");
  let currentStreak = 0;
  while (activity.has(cursor.format("YYYY-MM-DD"))) {
    currentStreak++;
    cursor = cursor.subtract(1, "day");
  }

  const daysPlayedThisMonth = playedDays.filter((d) => dayjs(d).isSame(now, "month")).length;
  return { currentStreak, bestStreak, daysPlayedThisMonth };
}
