import type { IKillerCage } from "@/lib/puzzles";

export interface ICellCageOutline {
  /** Shown in the cage's top-left cell only. */
  sum?: number;
  /** Sides where the cell borders a different cage, so the dashed outline is drawn. */
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
  /** Inner corners where both neighbours are in the cage but the diagonal cell isn't. */
  cornerTopLeft: boolean;
  cornerTopRight: boolean;
  cornerBottomLeft: boolean;
  cornerBottomRight: boolean;
}

/**
 * Works out, for every cell (keyed 1 to 81 like the board), how to draw its part of a cage outline.
 * `size` is the grid's width; the game uses 9, the How to Play diagrams also draw smaller grids.
 */
export default function getCageOutlines(cages: IKillerCage[] | undefined, size = 9) {
  const outlines: Record<number, ICellCageOutline> = {};
  if (!cages) return outlines;

  const cageOf = new Array<number>(size * size).fill(-1);
  cages.forEach((cage, id) => {
    for (const cell of cage.cells) cageOf[cell] = id;
  });

  const same = (cell: number, row: number, col: number) => {
    if (row < 0 || row >= size || col < 0 || col >= size) return false;
    return cageOf[row * size + col] === cageOf[cell];
  };

  cages.forEach((cage) => {
    const topLeft = Math.min(...cage.cells);
    for (const cell of cage.cells) {
      const row = Math.floor(cell / size);
      const col = cell % size;
      const up = same(cell, row - 1, col);
      const down = same(cell, row + 1, col);
      const left = same(cell, row, col - 1);
      const right = same(cell, row, col + 1);
      outlines[cell + 1] = {
        sum: cell === topLeft ? cage.sum : undefined,
        top: !up,
        right: !right,
        bottom: !down,
        left: !left,
        cornerTopLeft: up && left && !same(cell, row - 1, col - 1),
        cornerTopRight: up && right && !same(cell, row - 1, col + 1),
        cornerBottomLeft: down && left && !same(cell, row + 1, col - 1),
        cornerBottomRight: down && right && !same(cell, row + 1, col + 1),
      };
    }
  });

  return outlines;
}
