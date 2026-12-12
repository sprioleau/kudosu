import { generate, getUniqueSolution } from "sudoku-core";
import type { IGeneratedPuzzle, IKillerCage, TDifficultyName } from "./classic";

export type { IKillerCage };

interface IKillerConfig {
  /** Relative weights for cage sizes 1 to 6. */
  sizeWeights: [number, number, number, number, number, number];
  /** Digits revealed at the start. Extra givens are added only if needed for a single solution. */
  givens: number;
}

/**
 * Easier puzzles use smaller cages (fewer digit combinations per sum) and reveal some digits,
 * the way most Killer Sudoku apps do. Harder ones use bigger cages and start empty.
 */
export const KILLER_CONFIG: Record<TDifficultyName, IKillerConfig> = {
  easy: { sizeWeights: [0, 5, 4, 1, 0, 0], givens: 22 },
  medium: { sizeWeights: [0, 3, 4, 2, 0, 0], givens: 8 },
  hard: { sizeWeights: [0, 2, 4, 3, 1, 0], givens: 0 },
  expert: { sizeWeights: [0, 1, 3, 4, 2, 1], givens: 0 },
};

const ALL_DIGITS = 0b1111111110; // bits 1..9
/** Search budget per uniqueness check. Past it, a digit is revealed instead (see generateKiller). */
const MAX_NODES = 10_000;

// ---------------------------------------------------------------------------
// Random numbers: a small seeded generator so a seed always gives the same puzzle.

export function createRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type TRandom = () => number;

const shuffle = <T>(items: T[], random: TRandom) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const pickWeighted = (weights: readonly number[], random: TRandom) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = random() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll < 0) return i;
  }
  return weights.length - 1;
};

// ---------------------------------------------------------------------------
// Board geometry

const rowOf = (i: number) => Math.floor(i / 9);
const colOf = (i: number) => i % 9;
const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

export const orthogonalNeighbours = (i: number) => {
  const result: number[] = [];
  if (rowOf(i) > 0) result.push(i - 9);
  if (rowOf(i) < 8) result.push(i + 9);
  if (colOf(i) > 0) result.push(i - 1);
  if (colOf(i) < 8) result.push(i + 1);
  return result;
};

// ---------------------------------------------------------------------------
// Cage layout

/**
 * Splits the grid into connected cages. A cage never repeats a digit, which is the Killer rule.
 * Single-cell cages are avoided: a leftover cell joins a neighbouring cage when it can.
 */
export function createCages(solution: number[], config: IKillerConfig, random: TRandom) {
  const cageOf = new Array<number>(81).fill(-1);
  const cages: number[][] = [];

  for (const start of shuffle([...Array(81).keys()], random)) {
    if (cageOf[start] !== -1) continue;
    const target = pickWeighted(config.sizeWeights, random) + 1;
    const cage = [start];
    const digits = new Set([solution[start]]);
    cageOf[start] = cages.length;

    while (cage.length < target) {
      const options = cage
        .flatMap(orthogonalNeighbours)
        .filter((n) => cageOf[n] === -1 && !digits.has(solution[n]));
      if (options.length === 0) break;
      const next = options[Math.floor(random() * options.length)];
      cage.push(next);
      digits.add(solution[next]);
      cageOf[next] = cages.length;
    }
    cages.push(cage);
  }

  // Merge single-cell cages into a neighbouring cage that doesn't already hold the digit.
  const maxSize = config.sizeWeights.length;
  for (let id = 0; id < cages.length; id++) {
    if (cages[id].length !== 1) continue;
    const [cell] = cages[id];
    const target = shuffle(orthogonalNeighbours(cell), random)
      .map((n) => cageOf[n])
      .find(
        (other) =>
          other !== id &&
          cages[other].length < maxSize &&
          !cages[other].some((c) => solution[c] === solution[cell]),
      );
    if (target === undefined) continue;
    cages[target].push(cell);
    cageOf[cell] = target;
    cages[id] = [];
  }

  return cages
    .filter((cells) => cells.length > 0)
    .map((cells) => ({
      cells: [...cells].sort((a, b) => a - b),
      sum: cells.reduce((total, c) => total + solution[c], 0),
    }));
}

// ---------------------------------------------------------------------------
// Solver: counts solutions (up to a limit) using rows, columns, boxes and exact cage combinations.

const bitCount = (mask: number) => {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
};

/** COMBOS[size][sum] lists every set of `size` distinct digits adding up to `sum`, as bitmasks. */
const COMBOS: number[][][] = Array.from({ length: 10 }, () => Array.from({ length: 46 }, () => []));
for (let set = 1; set < 512; set++) {
  let sum = 0;
  for (let d = 1; d <= 9; d++) if (set & (1 << (d - 1))) sum += d;
  COMBOS[bitCount(set)][sum].push(set << 1);
}

const HOUSES: number[][] = [
  ...Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, c) => Array.from({ length: 9 }, (_, r) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, b) =>
    Array.from({ length: 9 }, (_, k) => {
      const r = Math.floor(b / 3) * 3 + Math.floor(k / 3);
      const c = (b % 3) * 3 + (k % 3);
      return r * 9 + c;
    }),
  ),
];

export interface ISolveResult {
  solutions: number[][];
  /** False when the search gave up after `maxNodes`, so the count is not conclusive. */
  complete: boolean;
}

export function solveKiller(
  givens: (number | null)[],
  cages: IKillerCage[],
  limit = 2,
  maxNodes = 200_000,
): ISolveResult {
  const grid = givens.map((v) => v ?? 0);
  const rows = new Array(9).fill(0);
  const cols = new Array(9).fill(0);
  const boxes = new Array(9).fill(0);
  const cageIndex = new Array<number>(81).fill(-1);
  const cageUsed = cages.map(() => 0);
  const cageLeftSum = cages.map((c) => c.sum);
  const cageLeftCells = cages.map((c) => c.cells.length);
  cages.forEach((cage, id) => {
    for (const c of cage.cells) cageIndex[c] = id;
  });

  const place = (i: number, d: number) => {
    const bit = 1 << d;
    grid[i] = d;
    rows[rowOf(i)] |= bit;
    cols[colOf(i)] |= bit;
    boxes[boxOf(i)] |= bit;
    const c = cageIndex[i];
    cageUsed[c] |= bit;
    cageLeftSum[c] -= d;
    cageLeftCells[c] -= 1;
  };
  const unplace = (i: number, d: number) => {
    const bit = 1 << d;
    grid[i] = 0;
    rows[rowOf(i)] &= ~bit;
    cols[colOf(i)] &= ~bit;
    boxes[boxOf(i)] &= ~bit;
    const c = cageIndex[i];
    cageUsed[c] &= ~bit;
    cageLeftSum[c] += d;
    cageLeftCells[c] += 1;
  };

  for (let i = 0; i < 81; i++) {
    if (grid[i]) {
      const d = grid[i];
      grid[i] = 0;
      place(i, d);
    }
  }

  // Digits that can still go in a cage: the union of every combination that fits what's left.
  const cageAllowed = (c: number) => {
    const left = cageLeftCells[c];
    const sum = cageLeftSum[c];
    if (left === 0) return 0;
    if (sum < 0 || sum > 45) return 0;
    const available = ALL_DIGITS & ~cageUsed[c];
    let allowed = 0;
    for (const combo of COMBOS[left][sum]) if ((combo & ~available) === 0) allowed |= combo;
    return allowed;
  };

  const solutions: number[][] = [];
  const cand = new Array<number>(81).fill(0);
  let nodes = 0;
  let aborted = false;

  const search = (): boolean => {
    if (++nodes > maxNodes) {
      aborted = true;
      return true;
    }
    const allowedByCage = cages.map((_, c) => cageAllowed(c));
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue;
      const mask =
        allowedByCage[cageIndex[i]] & ~(rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]);
      cand[i] = mask;
      const count = bitCount(mask);
      if (count === 0) return false;
      if (count < bestCount) {
        best = i;
        bestMask = mask;
        bestCount = count;
      }
    }
    if (best === -1) {
      solutions.push([...grid]);
      return solutions.length >= limit;
    }
    // Hidden singles: a digit with one possible cell in a row, column or box is forced there.
    if (bestCount > 1) {
      for (const house of HOUSES) {
        let placed = 0;
        for (const i of house) if (grid[i]) placed |= 1 << grid[i];
        for (let d = 1; d <= 9; d++) {
          const bit = 1 << d;
          if (placed & bit) continue;
          let spot = -1;
          let spots = 0;
          for (const i of house) {
            if (!grid[i] && cand[i] & bit) {
              spot = i;
              spots++;
              if (spots > 1) break;
            }
          }
          if (spots === 0) return false;
          if (spots === 1) {
            best = spot;
            bestMask = bit;
            bestCount = 1;
            break;
          }
        }
        if (bestCount === 1) break;
      }
    }
    for (let m = bestMask; m; m &= m - 1) {
      const d = 31 - Math.clz32(m & -m);
      place(best, d);
      const done = search();
      unplace(best, d);
      if (done) return true;
    }
    return false;
  };

  search();
  return { solutions, complete: !aborted };
}

// ---------------------------------------------------------------------------
// Generator

export function generateKiller(
  difficulty: TDifficultyName,
  seed?: number,
): IGeneratedPuzzle & { cages: IKillerCage[] } {
  const random = createRandom(seed ?? Math.floor(Math.random() * 2 ** 32));
  const config = KILLER_CONFIG[difficulty];

  const base = generate("L1", { seed: Math.floor(random() * 2 ** 31) });
  const solution = getUniqueSolution(base);
  if (!solution) throw new Error("Could not build a solution grid");

  const cages = createCages(solution, config, random);

  // Reveal the configured number of digits, spread at random.
  const givens: (number | null)[] = new Array(81).fill(null);
  const order = shuffle([...Array(81).keys()], random);
  for (const i of order.slice(0, config.givens)) givens[i] = solution[i];

  // Reveal more digits until exactly one solution is left: where two solutions disagree, or at
  // random when a layout is too open to check quickly (that keeps generation fast on phones).
  for (;;) {
    const { solutions, complete } = solveKiller(givens, cages, 2, MAX_NODES);
    if (complete && solutions.length === 1) break;
    if (complete && solutions.length === 0) throw new Error("Killer layout has no solution");
    let pool = [...Array(81).keys()].filter((i) => givens[i] == null);
    if (complete) {
      const [a, b] = solutions;
      pool = pool.filter((i) => a[i] !== b[i]);
    }
    const reveal = pool[Math.floor(random() * pool.length)];
    givens[reveal] = solution[reveal];
  }

  return {
    mode: "killer",
    difficulty,
    puzzle: givens.map((v) => (v == null ? "-" : String(v))).join(""),
    solution: solution.join(""),
    cages,
  };
}
