"use client";

import { useEffect, useId, useState } from "react";
import styles from "./pilot-workbench.module.css";

/** Stroke icons drawn on a 16-unit grid; CSS sets their size (--wb-icon). */
const iconPaths = {
  tutor: "M2.5 3.5h11v7H7l-3 2v-2H2.5zM5.5 7h5",
  widget: "M2.5 3h11v10h-11zM2.5 6h11M6 6v7",
  pinned: "M4 2.5h8v11l-4-2.6-4 2.6z",
  pin: "M9.6 1.9 14.1 6.4M10.7 3 6.6 6.1 3.9 6.4l5.7 5.7.3-2.7 3.1-4.1M6.7 9.3 2.3 13.7",
  close: "m3.6 3.6 8.8 8.8m0-8.8-8.8 8.8",
  notes: "M4.5 2.5h7.5v11l-3.75-2.4-3.75 2.4zM2.5 4.5v7",
} as const;

export function PaneIcon({ kind }: { kind: keyof typeof iconPaths }) {
  return (
    <svg className={styles.paneIcon} aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none"
      stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d={iconPaths[kind]} />
    </svg>
  );
}

/** A quiet icon button in a pane's title bar: muted until hover or focus, a full
 * 2.75rem target, and a tooltip on hover or keyboard focus that Escape dismisses.
 * The tooltip repeats the name, so it is hidden from assistive technology unless
 * it says more, in which case it describes the button. */
export function IconButton({
  icon,
  label,
  tooltip = label,
  onClick,
}: {
  icon: "pin" | "close";
  label: string;
  tooltip?: string;
  onClick: () => void;
}) {
  const tooltipId = useId();
  const [dismissed, setDismissed] = useState(false);
  const [hovered, setHovered] = useState(false);

  // A tooltip shown by hover is dismissed by Escape wherever focus is.
  useEffect(() => {
    if (!hovered) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [hovered]);

  return (
    <span
      className={styles.iconTip}
      data-dismissed={dismissed || undefined}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        setDismissed(false);
      }}
    >
      <button
        type="button"
        className={styles.iconButton}
        data-icon={icon}
        aria-label={label}
        aria-describedby={tooltip === label ? undefined : tooltipId}
        onClick={onClick}
        onKeyDown={(event) => {
          if (event.key === "Escape") setDismissed(true);
        }}
        onBlur={() => setDismissed(false)}
      >
        <PaneIcon kind={icon} />
      </button>
      <span className={styles.tooltip} id={tooltipId} aria-hidden="true">{tooltip}</span>
    </span>
  );
}
