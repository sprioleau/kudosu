import type { IGeneratedPuzzle } from "./classic";
import type { IPuzzleRequest } from "./generate";

export type { IGeneratedPuzzle, IKillerCage, TDifficultyName, TGameMode } from "./classic";
export type { IPuzzleRequest } from "./generate";

type TPending = { resolve: (p: IGeneratedPuzzle) => void; reject: (e: Error) => void };

let worker: Worker | undefined;
let nextId = 0;
const pending = new Map<number, TPending>();

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./puzzle.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (
    event: MessageEvent<{ id: number; puzzle?: IGeneratedPuzzle; error?: string }>,
  ) => {
    const { id, puzzle, error } = event.data;
    const request = pending.get(id);
    if (!request) return;
    pending.delete(id);
    if (puzzle) request.resolve(puzzle);
    else request.reject(new Error(error ?? "Puzzle generation failed"));
  };
  return worker;
}

/**
 * Generates a puzzle off the main thread, since harder levels can take a second or more.
 * Falls back to generating inline where Web Workers aren't available (tests, old browsers).
 */
function runGenerator(request: IPuzzleRequest): Promise<IGeneratedPuzzle> {
  if (typeof Worker === "undefined") {
    return import("./generate").then(({ generatePuzzleSync }) => generatePuzzleSync(request));
  }
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, request });
  });
}

const prefetched = new Map<string, Promise<IGeneratedPuzzle>>();
const cacheKey = (request: IPuzzleRequest) => `${request.mode ?? "classic"}_${request.difficulty}`;
const storageKey = (request: IPuzzleRequest) => `prefetched_puzzle_${cacheKey(request)}`;

// Prefetched puzzles are also kept in localStorage so they survive a reload.
function takeStoredPuzzle(request: IPuzzleRequest): IGeneratedPuzzle | undefined {
  try {
    const raw = window.localStorage.getItem(storageKey(request));
    window.localStorage.removeItem(storageKey(request));
    return raw ? (JSON.parse(raw) as IGeneratedPuzzle) : undefined;
  } catch {
    return undefined;
  }
}

function storePuzzle(request: IPuzzleRequest, puzzle: IGeneratedPuzzle) {
  try {
    window.localStorage.setItem(storageKey(request), JSON.stringify(puzzle));
  } catch {
    // Storage full or unavailable: the in-memory prefetch still works.
  }
}

/** Starts generating a random puzzle in the background so the next "New Game" is instant. */
export function prefetchPuzzle(request: IPuzzleRequest) {
  if (request.seed !== undefined) return;
  const key = cacheKey(request);
  if (prefetched.has(key) || window.localStorage.getItem(storageKey(request))) return;
  const promise = runGenerator(request);
  prefetched.set(key, promise);
  promise.then(
    (puzzle) => {
      if (prefetched.get(key) !== promise) return;
      prefetched.delete(key);
      storePuzzle(request, puzzle);
    },
    // A failed prefetch is dropped so the next request generates a fresh puzzle.
    () => prefetched.delete(key),
  );
}

/**
 * Returns a puzzle for the request. Unseeded requests use a prefetched puzzle when one is ready
 * and queue the next one, so harder levels don't keep players waiting.
 */
export function generatePuzzle(request: IPuzzleRequest): Promise<IGeneratedPuzzle> {
  if (request.seed !== undefined) return runGenerator(request);
  const key = cacheKey(request);
  const stored = takeStoredPuzzle(request);
  const inFlight = prefetched.get(key);
  prefetched.delete(key);
  const puzzle = stored ? Promise.resolve(stored) : (inFlight ?? runGenerator(request));
  puzzle.finally(() => prefetchPuzzle(request)).catch(() => {});
  return puzzle;
}
