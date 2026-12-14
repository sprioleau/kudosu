import { useEffect, useMemo, useState } from "react";
import { BiTrophy } from "react-icons/bi";
import { FiAward } from "react-icons/fi";
import { MdOutlineGridOn } from "react-icons/md";
import { RiMedalLine, RiTimerFlashLine, RiTimerLine } from "react-icons/ri";
import { TbAward, TbCrown } from "react-icons/tb";
import {
  ActivityGrid,
  AnimatedNumber,
  BackButton,
  Layout,
  StatisticsList,
  WelcomeToolbar,
} from "@/components";
import type { TGameMode } from "@/lib/puzzles";
import {
  computeGameStatistics,
  formatTime,
  getActivityByDay,
  getActivityWeeks,
  getDayStreaks,
  loadSavedGames,
} from "@/utils";
import type { TSavedGame, TStatisticsCategory } from "@/utils/getGameStatistics";

const ACTIVITY_WEEKS = 16;

const GAME_MODES: { value: TGameMode; label: string }[] = [
  { value: "classic", label: "Classic" },
  { value: "killer", label: "Killer" },
];

const BREAKDOWN_ROWS: { value: TStatisticsCategory; label: string; classicOnly?: boolean }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
  { value: "expert", label: "Expert" },
  { value: "daily", label: "Daily", classicOnly: true },
];

export interface IGameStatistic {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
}

const count = (value: number) => <AnimatedNumber value={value} />;
const time = (seconds: number | undefined) =>
  seconds === undefined ? (
    "–"
  ) : (
    <AnimatedNumber
      value={seconds}
      format={formatTime}
    />
  );

export default function Statistics() {
  const [mode, setMode] = useState<TGameMode>("classic");
  const [games, setGames] = useState<TSavedGame[]>();

  useEffect(() => {
    loadSavedGames().then(setGames);
  }, []);

  const activity = useMemo(() => (games ? getActivityByDay(games) : undefined), [games]);
  const stats = useMemo(
    () => (games ? computeGameStatistics(games, { mode, category: "all" }) : undefined),
    [games, mode],
  );

  if (!games || !activity || !stats) return null;

  const weeks = getActivityWeeks(activity, ACTIVITY_WEEKS);
  const streaks = getDayStreaks(activity);
  const breakdown = BREAKDOWN_ROWS.filter(
    ({ classicOnly }) => mode === "classic" || !classicOnly,
  ).map((row) => ({ ...row, stats: computeGameStatistics(games, { mode, category: row.value }) }));

  const records = [
    {
      title: "Records",
      stats: [
        { label: "Games Played", icon: <MdOutlineGridOn />, value: count(stats.gamesPlayed) },
        { label: "Games Won", icon: <TbCrown />, value: count(stats.gamesWon) },
        {
          label: "Win Rate",
          icon: <FiAward />,
          value: (
            <AnimatedNumber
              value={stats.winRate ?? 0}
              format={(n) => `${n}%`}
            />
          ),
        },
        { label: "Best Win Streak", icon: <RiMedalLine />, value: count(stats.bestStreak) },
        { label: "No-Mistake Wins", icon: <TbAward />, value: count(stats.winsWithNoMistakes) },
        { label: "No-Hint Wins", icon: <BiTrophy />, value: count(stats.winsWithNoHints) },
        { label: "Best Time", icon: <RiTimerFlashLine />, value: time(stats.bestTimeInSeconds) },
        { label: "Average Time", icon: <RiTimerLine />, value: time(stats.averageTimeInSeconds) },
      ],
    },
  ];

  return (
    <Layout
      headerContent={{
        left: <BackButton />,
        center: <h1 className="statistics__title">Statistics</h1>,
      }}
      footerContent={<WelcomeToolbar />}
      parentClassName="statistics"
    >
      <div className="statistics__list">
        <ActivityGrid weeks={weeks} />

        <ul className="statistics__summary">
          <li>
            <span className="statistics__summary-value">{count(streaks.currentStreak)}</span>
            <span className="statistics__summary-label">Day streak</span>
          </li>
          <li>
            <span className="statistics__summary-value">{count(streaks.bestStreak)}</span>
            <span className="statistics__summary-label">Best streak</span>
          </li>
          <li>
            <span className="statistics__summary-value">{count(streaks.daysPlayedThisMonth)}</span>
            <span className="statistics__summary-label">Days this month</span>
          </li>
        </ul>

        <fieldset className="statistics__modes segmented">
          <legend className="visually-hidden">Game mode</legend>
          {GAME_MODES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              className="segmented__option"
              onClick={() => setMode(value)}
            >
              {label}
            </button>
          ))}
        </fieldset>

        {stats.inProgress > 0 && (
          <p className="statistics__note text-muted">
            {stats.inProgress === 1
              ? "1 unfinished game isn't counted yet."
              : `${stats.inProgress} unfinished games aren't counted yet.`}
          </p>
        )}

        <StatisticsList statistics={records} />

        <section className="statistics__breakdown">
          <h2 className="statistics-list__title">By Difficulty</h2>
          <table className="statistics__table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="visually-hidden">Difficulty</span>
                </th>
                <th scope="col">Played</th>
                <th scope="col">Win rate</th>
                <th scope="col">Best time</th>
              </tr>
            </thead>
            <tbody>
              {breakdown.map(({ value, label, stats: row }) => (
                <tr key={value}>
                  <th scope="row">{label}</th>
                  <td>{row.gamesPlayed}</td>
                  <td>{row.winRate === undefined ? "–" : `${row.winRate}%`}</td>
                  <td>
                    {row.bestTimeInSeconds === undefined ? "–" : formatTime(row.bestTimeInSeconds)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </Layout>
  );
}
