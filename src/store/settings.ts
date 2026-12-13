import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORAGE_KEYS } from "@/constants";

export type TTheme = "system" | "light" | "dark";

export interface ISettings {
  /** Colour scheme. Dark by default; "system" follows the device setting. */
  theme: TTheme;
  /** Shade the row, column and box of the selected cell. */
  highlightArea: boolean;
  /** Shade every cell holding the same number as the selected cell. */
  highlightMatching: boolean;
  /** Show the running time above the board. The clock keeps counting either way. */
  showTimer: boolean;
  /** End the game after three mistakes. Off means mistakes are counted but never end the game. */
  mistakeLimit: boolean;
}

interface ISettingsState extends ISettings {
  setSetting: <K extends keyof ISettings>(key: K, value: ISettings[K]) => void;
  resetSettings: () => void;
}

export const DEFAULT_SETTINGS: ISettings = {
  theme: "dark",
  highlightArea: true,
  highlightMatching: true,
  showTimer: true,
  mistakeLimit: true,
};

const useSettingsStore = create<ISettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setSetting: (key, value) => set({ [key]: value } as Partial<ISettings>),
      resetSettings: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: STORAGE_KEYS.LOCAL_STORAGE.SETTINGS,
      // Version 1 made dark the default theme. Saved settings from before then still say "system"
      // because that was the old default, not a choice, so move them to dark.
      version: 1,
      migrate: (persisted, version) => {
        const settings = persisted as Partial<ISettings>;
        if (version < 1 && settings.theme === "system") return { ...settings, theme: "dark" };
        return settings;
      },
    },
  ),
);

export default useSettingsStore;
