import type { ReactNode } from "react";
import type { IKillerCage } from "@/lib/puzzles";
import type { IMiniCell } from "../MiniBoard";
import MiniBoard from "../MiniBoard";

/** A solved board the diagrams are drawn from, row by row. */
export const SOLUTION = [
  [5, 2, 8, 9, 6, 4, 7, 1, 3],
  [3, 6, 9, 7, 8, 1, 4, 5, 2],
  [4, 1, 7, 2, 5, 3, 9, 8, 6],
  [7, 3, 5, 8, 1, 9, 6, 2, 4],
  [2, 9, 1, 4, 7, 6, 8, 3, 5],
  [8, 4, 6, 5, 3, 2, 1, 7, 9],
  [6, 7, 2, 3, 9, 8, 5, 4, 1],
  [1, 5, 3, 6, 4, 7, 2, 9, 8],
  [9, 8, 4, 1, 2, 5, 3, 6, 7],
];

/** Which cells start filled in on the example puzzle (1 = given). */
const GIVENS = [
  "101010011",
  "010101100",
  "001000110",
  "100110001",
  "010010010",
  "100011001",
  "011000100",
  "001101010",
  "110010101",
];

const boxOf = (row: number, col: number) => Math.floor(row / 3) * 3 + Math.floor(col / 3);

type TCellFn = (row: number, col: number, value: number) => IMiniCell | undefined;

/** Builds a diagram's cells by asking `fn` about every cell of the solved board. */
function board(fn: TCellFn) {
  const cells: Record<number, IMiniCell> = {};
  SOLUTION.forEach((values, row) => {
    values.forEach((value, col) => {
      const cell = fn(row, col, value);
      if (cell) cells[row * 9 + col] = cell;
    });
  });
  return cells;
}

const isGiven = (row: number, col: number) => GIVENS[row][col] === "1";

const puzzleCells = board((row, col, value) => (isGiven(row, col) ? { value } : undefined));

const rulesCells = board((row, col, value) => {
  if (row === 5) return { value, tone: "row" };
  if (col === 2) return { value, tone: "column" };
  if (boxOf(row, col) === 2) return { value, tone: "box" };
  return { value };
});

// The selected cell is row 6, column 3 (0-based 5, 2), which holds a 6.
const SELECTED = { row: 5, col: 2 };
const playingCells = board((row, col, value) => {
  const selected = row === SELECTED.row && col === SELECTED.col;
  const inArea =
    row === SELECTED.row ||
    col === SELECTED.col ||
    boxOf(row, col) === boxOf(SELECTED.row, SELECTED.col);
  if (selected) return { value, entered: true, tone: "selected" };
  if (row === 7 && col === 4) return { value: 8, entered: true, tone: "wrong" };
  if (!isGiven(row, col)) return inArea ? { tone: "area" } : undefined;
  if (value === 6) return { value, tone: "match" };
  return { value, tone: inArea ? "area" : undefined };
});

const notesCells = board((row, col, value) => {
  if (isGiven(row, col)) return { value };
  if (row === 0 && col === 1) return { notes: [2, 3] };
  if (row === 0 && col === 3) return { notes: [7, 9] };
  if (row === 2 && col === 0) return { notes: [3, 4], tone: "selected" };
  if (row === 1 && col === 0) return { notes: [3, 4] };
  if (row === 4 && col === 0) return { notes: [2, 3] };
  if (row === 2 && col === 3) return { notes: [2, 7, 9] };
  return undefined;
});

const hintCells = board((row, col, value) => {
  if (isGiven(row, col)) return { value };
  if (row === 3 && col === 6) return { value, entered: true, tone: "hint" };
  return undefined;
});

// A single box (the top-left one of the board above), zoomed in, with its cages.
const box = (fn: (i: number, value: number) => IMiniCell | undefined) => {
  const cells: Record<number, IMiniCell> = {};
  for (let i = 0; i < 9; i++) {
    const cell = fn(i, SOLUTION[Math.floor(i / 3)][i % 3]);
    if (cell) cells[i] = cell;
  }
  return cells;
};

// 5 2 8 / 3 6 9 / 4 1 7
export const KILLER_CAGES: IKillerCage[] = [
  { cells: [0, 3], sum: 8 },
  { cells: [1, 2], sum: 10 },
  { cells: [4, 5], sum: 15 },
  { cells: [6, 7, 8], sum: 12 },
];
const killerCells = box((i, value) => ([0, 5, 7].includes(i) ? { value } : undefined));

// 1 2 8 / 3 4 9 / 5 6 7, laid out so the two-cell cages have only one way to make their sum.
export const TIP_CAGES: IKillerCage[] = [
  { cells: [0, 1], sum: 3 },
  { cells: [2, 5], sum: 17 },
  { cells: [3, 4, 6, 7, 8], sum: 25 },
];
const tipCells = box((i) => {
  if (i === 0 || i === 1) return { notes: [1, 2] };
  if (i === 2 || i === 5) return { notes: [8, 9] };
  return undefined;
});

export interface IHowToPlayPage {
  /** Groups pages under a heading: the basics, then Killer Sudoku. */
  section: "Sudoku" | "Killer Sudoku";
  title: string;
  figure: ReactNode;
  content: ReactNode;
}

export const PAGES: IHowToPlayPage[] = [
  {
    section: "Sudoku",
    title: "The board",
    figure: (
      <MiniBoard
        size={9}
        cells={puzzleCells}
        label="A 9 by 9 Sudoku board split into nine 3 by 3 boxes, with some numbers filled in"
      />
    ),
    content: (
      <ul>
        <li>The board is a 9×9 grid, split into nine 3×3 boxes.</li>
        <li>Some numbers are filled in to start. Your job is to fill in the rest.</li>
      </ul>
    ),
  },
  {
    section: "Sudoku",
    title: "The rules",
    figure: (
      <MiniBoard
        size={9}
        cells={rulesCells}
        label="A solved board with one row, one column and one box highlighted"
      />
    ),
    content: (
      <ul>
        <li>
          Every <b className="color-row">row</b>, <b className="color-column">column</b> and{" "}
          <b className="color-block">box</b> must hold each number from 1 to 9 exactly once.
        </li>
        <li>The puzzle is solved when every cell is filled in correctly.</li>
      </ul>
    ),
  },
  {
    section: "Sudoku",
    title: "Placing numbers",
    figure: (
      <MiniBoard
        size={9}
        cells={playingCells}
        label="A selected cell with its row, column and box shaded, matching sixes highlighted, and a wrong number in red"
      />
    ),
    content: (
      <ul>
        <li>Tap a cell, then tap a number. You can also type numbers and use the arrow keys.</li>
        <li>
          A wrong number shows in <b className="color-incorrect">red</b> and counts as a mistake.
          Three mistakes end the game, unless you turn off the limit in Settings.
        </li>
        <li>Once all nine of a number are placed, it leaves the number pad.</li>
      </ul>
    ),
  },
  {
    section: "Sudoku",
    title: "Notes",
    figure: (
      <MiniBoard
        size={9}
        cells={notesCells}
        label="Small pencil marks in empty cells showing the numbers that could go there"
      />
    ),
    content: (
      <ul>
        <li>
          Turn on <b className="accent-complementary">Notes</b> to jot down the numbers a cell could
          be. Tap a number again to remove it.
        </li>
        <li>Placing a number clears that note from its row, column and box.</li>
      </ul>
    ),
  },
  {
    section: "Sudoku",
    title: "Undo, erase and hints",
    figure: (
      <MiniBoard
        size={9}
        cells={hintCells}
        label="A cell filled in by a hint"
      />
    ),
    content: (
      <ul>
        <li>
          <b className="accent-complementary">Undo</b> takes back your last move, and{" "}
          <b className="accent-complementary">Erase</b> clears a wrong number.
        </li>
        <li>
          Stuck? A <b className="accent-complementary">Hint</b> fills in the selected cell. You get
          three each game.
        </li>
      </ul>
    ),
  },
  {
    section: "Killer Sudoku",
    title: "Cages",
    figure: (
      <MiniBoard
        size={3}
        cells={killerCells}
        cages={KILLER_CAGES}
        label="One box with dashed cages, each with a small sum in its corner"
      />
    ),
    content: (
      <ul>
        <li>Killer Sudoku follows the same rules, with dashed cages drawn over the board.</li>
        <li>The small number in a cage's corner is the sum of the numbers inside it.</li>
        <li>
          A number can't repeat inside a cage. Most Killer puzzles start with few or no numbers.
        </li>
      </ul>
    ),
  },
  {
    section: "Killer Sudoku",
    title: "Killer tips",
    figure: (
      <MiniBoard
        size={3}
        cells={tipCells}
        cages={TIP_CAGES}
        label="A box where a two cell cage summing to 3 must hold 1 and 2, and one summing to 17 must hold 8 and 9"
      />
    ),
    content: (
      <ul>
        <li>
          Some sums can only be made one way. Two cells adding to 3 must be 1 and 2, and 17 must be
          8 and 9.
        </li>
        <li>
          Every row, column and box adds up to 45. If you know the other cages in a box, the last
          one is 45 minus their total.
        </li>
      </ul>
    ),
  },
];
