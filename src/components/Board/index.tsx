import { useEffect } from "react";
import { useNavigate } from "react-router";
import { GameResultModal, Modal, PauseModal } from "@/components";
import { SUDOKU_PUZZLE_SIZE } from "@/constants";
import { usePersistGameData } from "@/hooks";
import useGameStore from "@/store";
import type { IPuzzleCell } from "@/utils/getBoard";
import Cell from "../Cell";

const GRID_REGIONS = Array.from({ length: SUDOKU_PUZZLE_SIZE }, (_, index) => index + 1);

const Board = () => {
  const navigate = useNavigate();
  const board = useGameStore((s) => s.board);
  const result = useGameStore((s) => s.result);
  const resumeGame = useGameStore((s) => s.resumeGame);
  const isPaused = useGameStore((s) => s.isPaused);

  usePersistGameData();

  // Only redirect when the game screen is opened without a board, not when it is cleared mid-game.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally runs on mount only
  useEffect(() => {
    if (!board) navigate("/");
  }, []);

  const handleNavigateToHome = () => navigate("/");

  const shouldShowPauseModal = isPaused && !result;
  const shouldShowGameResultModal = isPaused && Boolean(result);

  if (!board) return null;

  return (
    <div className="board">
      <ol className="board__cells">
        {Object.values(board).map((cell: IPuzzleCell) => (
          <Cell
            key={cell.key}
            cell={cell}
          />
        ))}
      </ol>
      <ul className="board__grid">
        {GRID_REGIONS.map((region) => (
          <li
            key={region}
            className="board__grid-cell"
          />
        ))}
      </ul>
      <Modal
        isVisible={shouldShowPauseModal}
        onClose={resumeGame}
      >
        <PauseModal />
      </Modal>
      <Modal
        isVisible={shouldShowGameResultModal}
        onClose={handleNavigateToHome}
      >
        <GameResultModal />
      </Modal>
    </div>
  );
};

export default Board;
