import { useState } from "react";
import { useNavigate } from "react-router";
import useGameStore, { EDifficulty } from "@/store";
import { toTitleCase } from "@/utils";

export default function DifficultySelectModal() {
  const createBoard = useGameStore((s) => s.createBoard);
  const navigate = useNavigate();
  const [generatingDifficulty, setGeneratingDifficulty] = useState<EDifficulty>();

  const handleDifficultySelect = async (difficulty: EDifficulty) => {
    if (generatingDifficulty) return;
    setGeneratingDifficulty(difficulty);
    try {
      await createBoard({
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
      <main className="difficulty-select__main">
        <ol className="difficulty-select__buttons-list">
          {Object.values(EDifficulty).map((difficulty) => (
            <li
              key={difficulty}
              className="difficulty-select__buttons-list-item"
            >
              <button
                type="button"
                className="difficulty-select__button rounded-full"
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
