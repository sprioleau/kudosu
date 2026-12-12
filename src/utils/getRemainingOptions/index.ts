import { SUDOKU_PUZZLE_SIZE } from "@/constants";
import type { TRemainingOptions } from "@/store";
import type { TBoard } from "@/utils/getBoard";
import getNumberOptions from "@/utils/getNumberOptions";

/**
 * Numbers the player can still place: every digit that appears on the board fewer than nine times,
 * including digits that don't appear at all yet. A digit is hidden from the number pad only once
 * all nine of it are on the board.
 */
const getRemainingOptions = (board: TBoard): TRemainingOptions => {
  const placements = new Map<number, number>();
  for (const { value } of Object.values(board)) {
    if (value) placements.set(value, (placements.get(value) ?? 0) + 1);
  }
  return getNumberOptions().filter((n) => (placements.get(n) ?? 0) < SUDOKU_PUZZLE_SIZE);
};

export default getRemainingOptions;
