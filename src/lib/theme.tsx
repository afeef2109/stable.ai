import { useEffect, useSyncExternalStore } from "react";

export type Theme = "dark" | "light";

let chosen: Theme | null = null; // also remembers the choice when storage is blocked
const listeners = new Set<() => void>();

function readTheme(): Theme {
  if (chosen) return chosen;
  try {
    if (localStorage.getItem("stable-theme") === "light") return "light";
  } catch { /* storage unavailable */ }
  return "dark";
}

function chooseTheme(theme: Theme) {
  chosen = theme;
  try { localStorage.setItem("stable-theme", theme); } catch { /* storage unavailable */ }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The visitor's light or dark choice, shared by the home page and the app. */
export function useStableTheme() {
  // The ready-made home page is written in dark, so the first render matches it.
  const theme = useSyncExternalStore(subscribe, readTheme, () => "dark" as Theme);
  useEffect(() => {
    const now = readTheme();
    const root = document.documentElement;
    root.dataset.theme = now;
    root.classList.toggle("dark", now === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", now === "dark" ? "#050505" : "#f7f7f8");
  }, [theme]);
  return { theme, flip: () => chooseTheme(readTheme() === "dark" ? "light" : "dark") };
}

export function ThemeToggle({ theme, onTheme, tabIndex }: { theme: Theme; onTheme: () => void; tabIndex?: number }) {
  const dark = theme === "dark";
  return (
    <button
      type="button"
      className="theme-btn"
      onClick={onTheme}
      tabIndex={tabIndex}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      {dark ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />
        </svg>
      )}
    </button>
  );
}
