import { useEffect, useMemo, useState } from "react";
import { BiTrophy } from "react-icons/bi";
import { FiAward } from "react-icons/fi";
import { MdOutlineGridOn } from "react-icons/md";
import { RiFireLine, RiMedalLine, RiTimerFlashLine, RiTimerLine } from "react-icons/ri";
import { TbAward, TbCrown } from "react-icons/tb";
import { AnimatedNumber, BackButton, Layout, StatisticsList, WelcomeToolbar } from "@/components";
import type { TGameMode } from "@/lib/puzzles";
import { computeGameStatistics, formatTime, loadSavedGames } from "@/utils";
import type { TSavedGame, TStatisticsCategory } from "@/utils/getGameStatistics";

const GAME_MODES: { value: TGameMode; label: string }[] = [
  { value: "classic", label: "Classic" },
  { value: "killer", label: "Killer" },
];

const CATEGORIES: { value: TStatisticsCategory; label: string; classicOnly?: boolean }[] = [
  { value: "all", label: "All" },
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

interface IStatisticsList {
  title: string;
  stats: IGameStatistic[];
}

const count = (value: number) => <AnimatedNumber value={value} />;
const time = (seconds: number | undefined) =>
  seconds === undefined ? (
    "N/A"
  ) : (
    <AnimatedNumber
      value={seconds}
      format={formatTime}
    />
  );

export default function Statistics() {
  const [mode, setMode] = useState<TGameMode>("classic");
  const [category, setCategory] = useState<TStatisticsCategory>("all");
  const [games, setGames] = useState<TSavedGame[]>();

  useEffect(() => {
    loadSavedGames().then(setGames);
  }, []);

  const categories = CATEGORIES.filter(({ classicOnly }) => mode === "classic" || !classicOnly);
  const stats = useMemo(
    () => (games ? computeGameStatistics(games, { mode, category }) : undefined),
    [games, mode, category],
  );

  if (!stats) return null;

  const streakUnit = category === "daily" ? "days" : "wins";

  const statistics: IStatisticsList[] = [
    {
      title: "Games",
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
        {
          label: "Wins with No Mistakes",
          icon: <TbAward />,
          value: count(stats.winsWithNoMistakes),
        },
        { label: "Wins with No Hints", icon: <BiTrophy />, value: count(stats.winsWithNoHints) },
      ],
    },
    {
      title: "Streaks",
      stats: [
        {
          label: `Current Streak (${streakUnit})`,
          icon: <RiFireLine />,
          value: count(stats.currentStreak),
        },
        {
          label: `Best Streak (${streakUnit})`,
          icon: <RiMedalLine />,
          value: count(stats.bestStreak),
        },
      ],
    },
    {
      title: "Time",
      stats: [
        { label: "Best Time", icon: <RiTimerFlashLine />, value: time(stats.bestTimeInSeconds) },
        { label: "Average Time", icon: <RiTimerLine />, value: time(stats.averageTimeInSeconds) },
      ],
    },
  ];

  const handleSelectMode = (value: TGameMode) => {
    setMode(value);
    if (value === "killer" && category === "daily") setCategory("all");
  };

  return (
    <Layout
      headerContent={{
        left: <BackButton />,
        center: <h1 className="statistics__title">Statistics</h1>,
      }}
      footerContent={<WelcomeToolbar />}
      parentClassName="statistics"
    >
      <fieldset className="statistics__modes segmented">
        <legend className="visually-hidden">Game mode</legend>
        {GAME_MODES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            className="segmented__option"
            onClick={() => handleSelectMode(value)}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <ul className="statistics__game-types">
        {categories.map(({ value, label }) => (
          <li key={value}>
            <button
              type="button"
              aria-pressed={category === value}
              className={`statistics__game-type-button${category === value ? " active" : ""}`}
              onClick={() => setCategory(value)}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
      <div className="statistics__list">
        {stats.inProgress > 0 && (
          <p className="statistics__note text-muted">
            {stats.inProgress === 1
              ? "1 unfinished game isn't counted yet."
              : `${stats.inProgress} unfinished games aren't counted yet.`}
          </p>
        )}
        <StatisticsList statistics={statistics} />
      </div>
    </Layout>
  );
}
