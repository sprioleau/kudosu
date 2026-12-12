import { describe, expect, it } from "vitest";
import type { TDifficultyName } from "./classic";
import { generateKiller, KILLER_CONFIG, orthogonalNeighbours, solveKiller } from "./killer";

const toGivens = (puzzle: string) => [...puzzle].map((c) => (c === "-" ? null : Number(c)));

describe("generateKiller", () => {
  describe.each(Object.keys(KILLER_CONFIG) as TDifficultyName[])("%s", (difficulty) => {
    const seeds = [1, 2, 3];
    const puzzles = seeds.map((seed) => generateKiller(difficulty, seed));

    it("has exactly one solution, and it is the stored one", () => {
      for (const killer of puzzles) {
        const { solutions, complete } = solveKiller(toGivens(killer.puzzle), killer.cages, 2, 5e6);
        expect(complete).toBe(true);
        expect(solutions).toHaveLength(1);
        expect(solutions[0].join("")).toBe(killer.solution);
      }
    });

    it("covers every cell with connected cages that never repeat a digit", () => {
      for (const { cages, solution } of puzzles) {
        const covered = cages.flatMap((c) => c.cells).sort((a, b) => a - b);
        expect(covered).toEqual([...Array(81).keys()]);
        expect(cages.reduce((total, c) => total + c.sum, 0)).toBe(405);
        for (const cage of cages) {
          const digits = cage.cells.map((c) => Number(solution[c]));
          expect(new Set(digits).size).toBe(digits.length);
          expect(digits.reduce((a, b) => a + b, 0)).toBe(cage.sum);
          expect(cage.cells.length).toBeLessThanOrEqual(6);
          // Connected: a flood fill from the first cell reaches the whole cage.
          const seen = new Set([cage.cells[0]]);
          const queue = [cage.cells[0]];
          for (let cell = queue.pop(); cell !== undefined; cell = queue.pop()) {
            for (const n of orthogonalNeighbours(cell)) {
              if (cage.cells.includes(n) && !seen.has(n)) {
                seen.add(n);
                queue.push(n);
              }
            }
          }
          expect(seen.size).toBe(cage.cells.length);
        }
      }
    });

    it("reveals only correct digits", () => {
      for (const { puzzle, solution } of puzzles) {
        [...puzzle].forEach((c, i) => {
          if (c !== "-") expect(c).toBe(solution[i]);
        });
      }
    });
  });

  it("uses bigger cages and fewer givens as difficulty rises", () => {
    const stats = (d: TDifficultyName) => {
      const ks = [11, 12, 13, 14].map((s) => generateKiller(d, s));
      const cages = ks.flatMap((k) => k.cages);
      return {
        size: cages.reduce((t, c) => t + c.cells.length, 0) / cages.length,
        givens: ks.reduce((t, k) => t + [...k.puzzle].filter((c) => c !== "-").length, 0) / 4,
      };
    };
    const easy = stats("easy");
    const expert = stats("expert");
    expect(expert.size).toBeGreaterThan(easy.size);
    expect(expert.givens).toBeLessThan(easy.givens);
  });

  it("is reproducible with a seed", () => {
    expect(generateKiller("medium", 99)).toEqual(generateKiller("medium", 99));
  });
});

describe("solveKiller", () => {
  it("finds several solutions when cages don't pin the grid down", () => {
    // One cage per row adding to 45 says nothing beyond normal Sudoku rules.
    const rows = Array.from({ length: 9 }, (_, r) => ({
      cells: Array.from({ length: 9 }, (_, c) => r * 9 + c),
      sum: 45,
    }));
    const { solutions } = solveKiller(new Array(81).fill(null), rows, 2);
    expect(solutions).toHaveLength(2);
  });
});
