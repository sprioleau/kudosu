import { useEffect } from "react";
import useSettingsStore from "@/store/settings";

/** Mirrors the theme setting onto <html data-theme>, which the light/dark colour rules key off. */
export default function useApplyTheme() {
  const theme = useSettingsStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") delete root.dataset.theme;
    else root.dataset.theme = theme;
  }, [theme]);
}
