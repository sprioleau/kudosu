import { useEffect } from "react";
import { AiOutlinePause } from "react-icons/ai";
import { useNavigate } from "react-router";
import { useElapsedTime } from "use-elapsed-time";
import useGameStore from "@/store";
import useSettingsStore from "@/store/settings";
import { formatTime, toTitleCase } from "@/utils";

const GameInfo = () => {
  const navigate = useNavigate();
  const [mistakes, totalMistakes] = useGameStore((s) => s.mistakes);
  const difficulty = useGameStore((s) => s.difficulty);
  const mode = useGameStore((s) => s.mode);
  const isPaused = useGameStore((s) => s.isPaused);
  const elapsedTimeSeconds = useGameStore((s) => s.elapsedTimeSeconds);
  const pauseGame = useGameStore((s) => s.pauseGame);
  const updateElapsedTimeSeconds = useGameStore((s) => s.updateElapsedTimeSeconds);
  const showTimer = useSettingsStore((s) => s.showTimer);
  const mistakeLimit = useSettingsStore((s) => s.mistakeLimit);

  const { elapsedTime } = useElapsedTime({
    isPlaying: !isPaused,
    updateInterval: 1, // in secondss
    startAt: elapsedTimeSeconds,
    onUpdate(elapsedTime) {
      updateElapsedTimeSeconds(elapsedTime);
    },
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: keeps the original keydown listener registration order
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || isPaused) return;
      pauseGame();
      navigate("/");
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPaused]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: keeps the original keydown listener registration order
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if (!["b", "o"].includes(e.key)) return;
      if (e.key === "b") navigate("/");
      if (e.key === "o") navigate("/options");
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const handlePause = () => {
    pauseGame();
  };

  return (
    <div className="game-info">
      <span className="game-info__difficulty">
        {mode === "killer" ? "Killer" : "Difficulty"}: {toTitleCase(difficulty)}
      </span>
      <span className="game-info__attempts">
        Mistakes: {mistakeLimit ? `${mistakes}/${totalMistakes}` : mistakes}
      </span>
      <span className="game-info__time">
        <button
          type="button"
          className="game-info__pause-button"
          onClick={handlePause}
        >
          {showTimer ? `Time: ${formatTime(elapsedTime)} ` : "Pause "}
          <span className="game-info__pause-icon">
            <AiOutlinePause />
          </span>
        </button>
      </span>
    </div>
  );
};

export default GameInfo;
