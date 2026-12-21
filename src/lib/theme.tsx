import { useEffect, useState } from "react";

export type Theme = "dark" | "light";

function readTheme(): Theme {
  try {
    const t = localStorage.getItem("stable-theme");
    if (t === "light" || t === "dark") return t;
  } catch { /* storage unavailable */ }
  return "dark";
}

/** The visitor's light or dark choice, shared by the home page and the app. */
export function useStableTheme() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle("dark", theme === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#050505" : "#f7f7f8");
    try { localStorage.setItem("stable-theme", theme); } catch { /* storage unavailable */ }
  }, [theme]);
  return { theme, flip: () => setTheme((t) => (t === "dark" ? "light" : "dark")) };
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
