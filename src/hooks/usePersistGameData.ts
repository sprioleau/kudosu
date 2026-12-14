import localforage from "localforage";
import { useEffect } from "react";
import useGameStore, { type IInitialState } from "@/store";

export type TExsistingGameState = Pick<
  IInitialState,
  | "mode"
  | "board"
  | "dailyChallengeData"
  | "difficulty"
  | "mistakes"
  | "result"
  | "completedAt"
  | "remainingNumberOptions"
  | "hintsRemaining"
  | "elapsedTimeSeconds"
>;

export default function usePersistGameData() {
  const boardId = useGameStore((s) => s.boardId);

  useEffect(() => {
    const unsubscribe = useGameStore.subscribe(
      async ({
        mode,
        board,
        dailyChallengeData,
        difficulty,
        mistakes,
        result,
        completedAt,
        remainingNumberOptions,
        hintsRemaining,
        elapsedTimeSeconds,
      }) => {
        if (!boardId) return;

        await localforage.setItem(boardId, {
          mode,
          board,
          dailyChallengeData,
          difficulty,
          mistakes,
          result,
          completedAt,
          remainingNumberOptions,
          hintsRemaining,
          elapsedTimeSeconds,
        });
      },
    );

    return () => unsubscribe();
  }, [boardId]);
}
