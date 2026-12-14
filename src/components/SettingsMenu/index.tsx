import localforage from "localforage";
import { useState } from "react";
import { STORAGE_KEYS } from "@/constants";
import useGameStore from "@/store";
import useSettingsStore, { type ISettings, type TTheme } from "@/store/settings";
import BackButton from "../BackButton";
import Layout from "../Layout";
import Modal from "../Modal";

const THEMES: { value: TTheme; label: string }[] = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "system", label: "System" },
];

type TToggleKey = Exclude<keyof ISettings, "theme">;

const GAMEPLAY_TOGGLES: { key: TToggleKey; label: string; description: string }[] = [
  {
    key: "highlightArea",
    label: "Highlight row, column and box",
    description: "Shade the cells that share a row, column or box with the selected cell.",
  },
  {
    key: "highlightMatching",
    label: "Highlight matching numbers",
    description: "Shade every cell holding the same number as the selected cell.",
  },
  {
    key: "showTimer",
    label: "Show timer",
    description: "Show the time above the board. Your time is still recorded when it's hidden.",
  },
  {
    key: "mistakeLimit",
    label: "Mistake limit",
    description: "End the game after 3 mistakes. When off, mistakes are counted but never end it.",
  },
];

function SettingSwitch({ setting, id }: { setting: TToggleKey; id: string }) {
  const checked = useSettingsStore((s) => s[setting]);
  const setSetting = useSettingsStore((s) => s.setSetting);

  return (
    <input
      type="checkbox"
      role="switch"
      id={id}
      aria-checked={checked}
      className="settings__switch"
      checked={checked}
      onChange={(e) => setSetting(setting, e.target.checked)}
    />
  );
}

export default function SettingsMenu() {
  const theme = useSettingsStore((s) => s.theme);
  const setSetting = useSettingsStore((s) => s.setSetting);
  const resetGame = useGameStore((s) => s.resetGame);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [hasReset, setHasReset] = useState(false);

  const handleReset = async () => {
    await localforage.clear();
    localStorage.removeItem(STORAGE_KEYS.LOCAL_STORAGE.CURRENT_GAME_STATE);
    resetGame();
    setIsConfirmingReset(false);
    setHasReset(true);
  };

  return (
    <Layout
      headerContent={{
        left: <BackButton />,
        center: <h1>Settings</h1>,
      }}
      parentClassName="settings"
    >
      <div className="settings__wrapper">
        <section
          className="settings__section"
          aria-labelledby="settings-appearance"
        >
          <h2
            id="settings-appearance"
            className="settings__heading"
          >
            Appearance
          </h2>
          <fieldset className="settings__row settings__row--stacked settings__fieldset">
            <legend className="settings__label settings__legend">Theme</legend>
            <div className="segmented">
              {THEMES.map(({ value, label }) => (
                <label
                  key={value}
                  className="segmented__option"
                >
                  <input
                    type="radio"
                    name="theme"
                    value={value}
                    className="visually-hidden"
                    checked={theme === value}
                    onChange={() => setSetting("theme", value)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section
          className="settings__section"
          aria-labelledby="settings-gameplay"
        >
          <h2
            id="settings-gameplay"
            className="settings__heading"
          >
            Gameplay
          </h2>
          <ul className="settings__list">
            {GAMEPLAY_TOGGLES.map(({ key, label, description }) => (
              <li key={key}>
                <label
                  className="settings__row"
                  htmlFor={`setting-${key}`}
                >
                  <span className="settings__text">
                    <span className="settings__label">{label}</span>
                    <span className="settings__description">{description}</span>
                  </span>
                  <SettingSwitch
                    setting={key}
                    id={`setting-${key}`}
                  />
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="settings__section"
          aria-labelledby="settings-data"
        >
          <h2
            id="settings-data"
            className="settings__heading"
          >
            Data
          </h2>
          <div className="settings__row settings__row--stacked">
            <div className="settings__text">
              <span className="settings__label">Reset progress</span>
              <span
                className="settings__description"
                aria-live="polite"
              >
                {hasReset
                  ? "Your statistics, daily challenges and current game were cleared."
                  : "Clear your statistics, daily challenge progress and current game. Your settings are kept."}
              </span>
            </div>
            <button
              type="button"
              className="settings__reset-button danger rounded-full"
              onClick={() => setIsConfirmingReset(true)}
            >
              Reset progress
            </button>
          </div>
        </section>
      </div>

      <Modal
        isVisible={isConfirmingReset}
        onClose={() => setIsConfirmingReset(false)}
      >
        <div className="settings__confirm">
          <h2>Reset progress?</h2>
          <p>This clears your statistics, daily challenges and current game. It can't be undone.</p>
          <div className="settings__confirm-buttons">
            <button
              type="button"
              className="danger filled rounded-full"
              onClick={handleReset}
            >
              Reset
            </button>
            <button
              type="button"
              className="secondary rounded-full"
              onClick={() => setIsConfirmingReset(false)}
              // biome-ignore lint/a11y/noAutofocus: the safe choice gets focus in a destructive confirmation
              autoFocus
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
