import { useEffect, useState } from "react";
import { BiTimeFive } from "react-icons/bi";
import { useNavigate } from "react-router";
import {
  DailyChallengeCard,
  DevelopmentButtons,
  DifficultySelectModal,
  Layout,
  Logo,
  Modal,
  OptionsButton,
  WelcomeToolbar,
} from "@/components";
import { prefetchPuzzle } from "@/lib/puzzles";
import useGameStore, { EDifficulty } from "@/store";
import { formatTime, toTitleCase } from "@/utils";

export default function Welcome() {
  const [shouldShowDifficultySelectModal, setShouldShowDifficultySelectModal] = useState(false);
  // Build one puzzle per difficulty in the background so "New Game" starts instantly.
  useEffect(() => {
    for (const difficulty of Object.values(EDifficulty)) prefetchPuzzle({ difficulty });
  }, []);

  const navigate = useNavigate();
  const elapsedTimeSeconds = useGameStore((s) => s.elapsedTimeSeconds);
  const result = useGameStore((s) => s.result);
  const resumeGame = useGameStore((s) => s.resumeGame);
  const difficulty = useGameStore((s) => s.difficulty);
  const mode = useGameStore((s) => s.mode);

  const handleShowDifficultySelectModal = () => {
    setShouldShowDifficultySelectModal(true);
  };

  const handleCloseModal = () => {
    setShouldShowDifficultySelectModal(false);
  };

  const handleContinueGame = () => {
    resumeGame();
    navigate("/game");
  };

  const shouldShowContinueButton = elapsedTimeSeconds > 0 && !result;

  return (
    <Layout
      headerContent={{ right: <OptionsButton /> }}
      footerContent={<WelcomeToolbar />}
      parentClassName="welcome"
    >
      <DailyChallengeCard />
      <header className="welcome__header">
        <Logo />
        <span className="welcome__subtitle">
          by{" "}
          <a
            href="https://github.com/sprioleau"
            target="_blank"
            rel="noopener"
          >
            @sprioleau
          </a>
        </span>
      </header>
      <div className="welcome__buttons">
        {shouldShowContinueButton && (
          <button
            type="button"
            className="welcome__button rounded-full"
            onClick={handleContinueGame}
            // biome-ignore lint/a11y/noAutofocus: focuses the primary action when returning to an unfinished game
            autoFocus
          >
            Continue Game{" "}
            <span className="welcome__button-secondary text-muted">
              <BiTimeFive />
              &nbsp;{formatTime(elapsedTimeSeconds)} - {mode === "killer" ? "Killer " : ""}
              {toTitleCase(difficulty)}
            </span>
          </button>
        )}
        <button
          type="button"
          className={`welcome__button rounded-full${shouldShowContinueButton ? " secondary" : ""}`}
          onClick={handleShowDifficultySelectModal}
        >
          New Game
        </button>
      </div>
      <Modal
        isVisible={shouldShowDifficultySelectModal}
        onClose={handleCloseModal}
      >
        <DifficultySelectModal />
      </Modal>
      <DevelopmentButtons />
    </Layout>
  );
}
