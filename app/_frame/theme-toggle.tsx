"use client";

import { THEME_COLORS, THEME_KEY, type Theme } from "@/lib/theme";
import styles from "./theme-toggle.module.css";

// The browser's own chrome follows the page. The restore script in <head>
// made the one theme-color meta (lib/theme.ts); if it has gone, make it again.
function showThemeColor(theme: Theme) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  meta.content = THEME_COLORS[theme];
}

// The button holds no state. The theme is an attribute on <html>, and CSS
// shows the icon and accessible label for the theme the button switches to. Every
// toggle on the page stays in step, and the server and the browser render
// the same markup whatever theme is saved. The bar, the small-screen menu and
// the footer all draw this one quiet icon button.
export default function ThemeToggle() {
  function toggleTheme() {
    const next: Theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    showThemeColor(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // The theme still applies during this visit.
    }
  }

  return (
    <button className={`button quiet ${styles.toggle}`} type="button" onClick={toggleTheme}>
      <span className={styles.toLight}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </svg>
        <span className="visually-hidden">Switch to light theme</span>
      </span>
      <span className={styles.toDark}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M20.8 14.5A9 9 0 0 1 9.5 3.2 9 9 0 1 0 20.8 14.5Z" />
        </svg>
        <span className="visually-hidden">Switch to dark theme</span>
      </span>
    </button>
  );
}
