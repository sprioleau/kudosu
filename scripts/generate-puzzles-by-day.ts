// Regenerates src/constants/puzzlesByDay.json: one daily challenge per day of the year.
// Each entry is "<difficulty index><81-char puzzle, 0 for empty><81-char solution>".
// Note: running this replaces every daily puzzle, including ones players have already started.
import { writeFileSync } from "node:fs";
import { generateClassic, type TDifficultyName } from "../src/lib/puzzles/classic.ts";

const DAYS_IN_YEAR = 366;
const DIFFICULTIES: TDifficultyName[] = ["easy", "medium", "hard", "expert"];

const puzzles: Record<string, string> = {};

for (let day = 1; day <= DAYS_IN_YEAR; day++) {
  const difficulty = DIFFICULTIES[Math.floor(Math.random() * DIFFICULTIES.length)];
  const { puzzle, solution } = generateClassic(difficulty, day);
  puzzles[day] = `${DIFFICULTIES.indexOf(difficulty)}${puzzle.replace(/-/g, "0")}${solution}`;
}

writeFileSync("src/constants/puzzlesByDay.json", JSON.stringify(puzzles));
console.log(`Wrote ${Object.keys(puzzles).length} daily puzzles.`);
