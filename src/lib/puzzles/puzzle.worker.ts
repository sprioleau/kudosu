import { generatePuzzleSync, type IPuzzleRequest } from "./generate";

self.onmessage = (event: MessageEvent<{ id: number; request: IPuzzleRequest }>) => {
  const { id, request } = event.data;
  try {
    self.postMessage({ id, puzzle: generatePuzzleSync(request) });
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
