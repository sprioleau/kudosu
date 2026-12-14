import dayjs from "dayjs";
import dayOfYear from "dayjs/plugin/dayOfYear";
import { describe, expect, it } from "vitest";
import { EDifficulty, EGameResult } from "@/store";
import {
  computeGameStatistics,
  getActivityByDay,
  getActivityWeeks,
  getDailyChallengeDate,
  getDayStreaks,
  type TSavedGame,
} from ".";

dayjs.extend(dayOfYear);

const board = {} as TSavedGame["board"];
const now = dayjs("2026-12-14T12:00:00");

const game = (overrides: Partial<TSavedGame>): TSavedGame => ({
  board,
  mode: "classic",
  difficulty: EDifficulty.easy,
  mistakes: [0, 3],
  hintsRemaining: 3,
  elapsedTimeSeconds: 300,
  ...overrides,
});

const daily = (date: string, result?: EGameResult): TSavedGame => {
  const d = dayjs(date);
  return game({
    result,
    dailyChallengeData: {
      dayOfYear: d.dayOfYear(),
      year: d.year(),
      hasSolved: result === EGameResult.Win,
    },
  });
};

describe("computeGameStatistics", () => {
  it("filters by tab: difficulty, daily and mode", () => {
    const games = [
      game({ result: EGameResult.Win }),
      game({ difficulty: EDifficulty.hard, result: EGameResult.Win }),
      game({ mode: "killer", difficulty: EDifficulty.medium, result: EGameResult.Win }),
      daily("2026-12-14", EGameResult.Win),
    ];
    expect(
      computeGameStatistics(games, { mode: "classic", category: "easy" }, now).gamesPlayed,
    ).toBe(1);
    expect(
      computeGameStatistics(games, { mode: "classic", category: "hard" }, now).gamesPlayed,
    ).toBe(1);
    expect(
      computeGameStatistics(games, { mode: "classic", category: "daily" }, now).gamesPlayed,
    ).toBe(1);
    expect(
      computeGameStatistics(games, { mode: "classic", category: "all" }, now).gamesPlayed,
    ).toBe(3);
    expect(computeGameStatistics(games, { mode: "killer", category: "all" }, now).gamesPlayed).toBe(
      1,
    );
    expect(
      computeGameStatistics(games, { mode: "killer", category: "easy" }, now).gamesPlayed,
    ).toBe(0);
  });

  it("works out the win rate as a real percentage", () => {
    const games = [
      game({ result: EGameResult.Win }),
      game({ result: EGameResult.Lose }),
      game({ result: EGameResult.Lose }),
    ];
    expect(computeGameStatistics(games, { mode: "classic", category: "all" }, now).winRate).toBe(
      33,
    );
  });

  it("leaves unfinished games out of the totals and counts them separately", () => {
    const games = [game({ result: EGameResult.Win }), game({ elapsedTimeSeconds: 40 })];
    const stats = computeGameStatistics(games, { mode: "classic", category: "all" }, now);
    expect(stats).toMatchObject({ gamesPlayed: 1, gamesWon: 1, winRate: 100, inProgress: 1 });
  });

  it("finds best and average times from wins only", () => {
    const games = [
      game({ result: EGameResult.Win, elapsedTimeSeconds: 200 }),
      game({ result: EGameResult.Win, elapsedTimeSeconds: 400 }),
      game({ result: EGameResult.Lose, elapsedTimeSeconds: 50 }),
    ];
    const stats = computeGameStatistics(games, { mode: "classic", category: "all" }, now);
    expect(stats).toMatchObject({ bestTimeInSeconds: 200, averageTimeInSeconds: 300 });
  });

  it("counts wins with no mistakes and no hints", () => {
    const games = [
      game({ result: EGameResult.Win }),
      game({ result: EGameResult.Win, mistakes: [1, 3] }),
      game({ result: EGameResult.Win, hintsRemaining: 2 }),
    ];
    const stats = computeGameStatistics(games, { mode: "classic", category: "all" }, now);
    expect(stats).toMatchObject({ winsWithNoMistakes: 2, winsWithNoHints: 2 });
  });

  it("counts daily streaks by consecutive days, ending today or yesterday", () => {
    const games = [
      daily("2026-12-01", EGameResult.Win),
      daily("2026-12-02", EGameResult.Win),
      daily("2026-12-03", EGameResult.Win),
      daily("2026-12-12", EGameResult.Win),
      daily("2026-12-13", EGameResult.Win),
    ];
    const stats = computeGameStatistics(games, { mode: "classic", category: "daily" }, now);
    expect(stats).toMatchObject({ currentStreak: 2, bestStreak: 3 });

    const broken = computeGameStatistics(
      games.slice(0, 4),
      { mode: "classic", category: "daily" },
      now,
    );
    expect(broken.currentStreak).toBe(0);
  });

  it("counts win streaks in the order games finished", () => {
    const at = (minute: number) => `2026-12-14T10:${String(minute).padStart(2, "0")}:00.000Z`;
    const games = [
      game({ result: EGameResult.Win, completedAt: at(1) }),
      game({ result: EGameResult.Win, completedAt: at(2) }),
      game({ result: EGameResult.Lose, completedAt: at(3) }),
      game({ result: EGameResult.Win, completedAt: at(4) }),
    ];
    const stats = computeGameStatistics(games, { mode: "classic", category: "all" }, now);
    expect(stats).toMatchObject({ currentStreak: 1, bestStreak: 2 });
  });
});

describe("getDailyChallengeDate", () => {
  it("uses the saved year, or the current year for older saves", () => {
    expect(getDailyChallengeDate({ dayOfYear: 348, year: 2025 }, now).format("YYYY-MM-DD")).toBe(
      "2025-12-14",
    );
    expect(getDailyChallengeDate({ dayOfYear: 348 }, now).format("YYYY-MM-DD")).toBe("2026-12-14");
  });
});

describe("activity", () => {
  const finishedOn = (iso: string, result = EGameResult.Win, extra: Partial<TSavedGame> = {}) =>
    game({ result, completedAt: iso, ...extra });

  it("counts finished games and solved dailies per day, ignoring unfinished games", () => {
    const activity = getActivityByDay(
      [
        finishedOn("2026-12-14T09:00:00"),
        finishedOn("2026-12-14T10:00:00", EGameResult.Lose),
        game({ elapsedTimeSeconds: 30 }),
        daily("2026-12-10", EGameResult.Win),
      ],
      now,
    );
    expect(activity.get("2026-12-14")).toMatchObject({ finished: 2, wins: 1, dailySolved: false });
    expect(activity.get("2026-12-10")).toMatchObject({ finished: 1, wins: 1, dailySolved: true });
    expect(activity.size).toBe(2);
  });

  it("lays out whole weeks ending with the one that holds today", () => {
    const weeks = getActivityWeeks(new Map(), 16, now);
    expect(weeks).toHaveLength(16);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    const days = weeks.flat();
    expect(days.filter((d) => !d.future).at(-1)?.date).toBe("2026-12-14");
    expect(dayjs(days[0].date).day()).toBe(0);
  });

  it("counts day streaks and days played this month", () => {
    const activity = getActivityByDay(
      ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-12", "2026-12-13", "2026-12-14"].map(
        (d) => finishedOn(`${d}T12:00:00`),
      ),
      now,
    );
    expect(getDayStreaks(activity, now)).toEqual({
      currentStreak: 3,
      bestStreak: 3,
      daysPlayedThisMonth: 4,
    });
  });
});
