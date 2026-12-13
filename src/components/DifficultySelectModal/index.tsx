import { useState } from "react";
import { useNavigate } from "react-router";
import type { TGameMode } from "@/lib/puzzles";
import useGameStore, { EDifficulty } from "@/store";
import { toTitleCase } from "@/utils";

const GAME_MODES: { value: TGameMode; label: string }[] = [
  { value: "classic", label: "Classic" },
  { value: "killer", label: "Killer" },
];

export default function DifficultySelectModal() {
  const createBoard = useGameStore((s) => s.createBoard);
  const navigate = useNavigate();
  const lastMode = useGameStore((s) => s.mode);
  const [mode, setMode] = useState<TGameMode>(lastMode ?? "classic");
  const [generatingDifficulty, setGeneratingDifficulty] = useState<EDifficulty>();

  const handleDifficultySelect = async (difficulty: EDifficulty) => {
    if (generatingDifficulty) return;
    setGeneratingDifficulty(difficulty);
    try {
      await createBoard({
        mode,
        difficulty,
        onBoardCreated: () => navigate("/game"),
      });
    } finally {
      setGeneratingDifficulty(undefined);
    }
  };

  return (
    <div className="difficulty-select">
      <header className="difficulty-select__header">
        <h2 className="difficulty-select__title">New Game</h2>
        <span
          className="difficulty-select__subtitle"
          aria-live="polite"
        >
          {generatingDifficulty ? "Creating your puzzle…" : "Select difficulty"}
        </span>
      </header>
      <fieldset className="difficulty-select__modes segmented">
        <legend className="visually-hidden">Game mode</legend>
        {GAME_MODES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            className="difficulty-select__mode segmented__option"
            onClick={() => setMode(value)}
            disabled={Boolean(generatingDifficulty)}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <main className="difficulty-select__main">
        <ol className="difficulty-select__buttons-list">
          {Object.values(EDifficulty).map((difficulty) => (
            <li
              key={difficulty}
              className="difficulty-select__buttons-list-item"
            >
              <button
                type="button"
                className="difficulty-select__button secondary rounded-full"
                onClick={() => handleDifficultySelect(difficulty)}
                disabled={Boolean(generatingDifficulty)}
                aria-busy={generatingDifficulty === difficulty}
              >
                {toTitleCase(difficulty)}
              </button>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
