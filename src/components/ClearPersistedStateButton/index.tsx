import localforage from "localforage";
import { isMobileDevice, STORAGE_KEYS } from "@/constants";
import useGameStore from "@/store";

export default function ClearPersistedStateButton() {
  const resetGame = useGameStore((s) => s.resetGame);

  if (process.env.NODE_ENV !== "development" || isMobileDevice) return null;

  const handleClearPersistedState = async () => {
    await localforage.clear();
    localStorage.removeItem(STORAGE_KEYS.LOCAL_STORAGE.CURRENT_GAME_STATE);
    resetGame();
    window.location.pathname = "/";
  };

  return (
    <button
      type="button"
      onClick={handleClearPersistedState}
    >
      Clear Persisted State
    </button>
  );
}
