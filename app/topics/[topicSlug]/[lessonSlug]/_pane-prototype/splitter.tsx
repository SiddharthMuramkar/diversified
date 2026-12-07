"use client";

// Throwaway prototype (#42). One divider for both splits: pointer drag, arrow
// keys, Home/End to the limits, Enter or double-click to reset. Shares are
// fractions, so the grid tracks stay in fr and can interpolate.
import { useRef } from "react";

export const clampFraction = (value: number, limits: { min: number; max: number }) => Math.min(limits.max, Math.max(limits.min, value));

/** Allowed share of the first pane, given the container size and each side's minimum, in px. */
export function fractionLimits(size: number, minFirst: number, minSecond: number) {
  if (size <= 0) return { min: 0.2, max: 0.8 };
  const min = Math.min(0.5, minFirst / size);
  return { min, max: Math.max(min, 1 - Math.min(0.5, minSecond / size)) };
}

export default function Splitter({
  orientation, fraction, limits, onChange, onReset, label, controls, valueText, tip,
}: {
  orientation: "vertical" | "horizontal";
  fraction: number;
  limits: { min: number; max: number };
  onChange: (fraction: number) => void;
  onReset: () => void;
  label: string;
  controls: string;
  valueText: string;
  tip: string;
}) {
  const drag = useRef<number | null>(null);
  const vertical = orientation === "vertical";
  const percent = (value: number) => Math.round(value * 100);

  function track(element: HTMLElement) {
    const container = element.parentElement!.getBoundingClientRect();
    const grip = element.getBoundingClientRect();
    return vertical
      ? { start: container.left, size: container.width - grip.width, grip: grip.width }
      : { start: container.top, size: container.height - grip.height, grip: grip.height };
  }

  return (
    <div
      className="pp-splitter"
      role="separator"
      tabIndex={0}
      data-orientation={orientation}
      aria-orientation={orientation}
      aria-label={label}
      aria-controls={controls}
      aria-valuemin={percent(limits.min)}
      aria-valuemax={percent(limits.max)}
      aria-valuenow={percent(fraction)}
      aria-valuetext={valueText}
      title={tip}
      onKeyDown={(event) => {
        const { size } = track(event.currentTarget);
        const step = size > 0 ? 36 / size : 0.03;
        const back = vertical ? "ArrowLeft" : "ArrowUp";
        const forward = vertical ? "ArrowRight" : "ArrowDown";
        if (event.key === back) onChange(clampFraction(fraction - step, limits));
        else if (event.key === forward) onChange(clampFraction(fraction + step, limits));
        else if (event.key === "Home") onChange(limits.min);
        else if (event.key === "End") onChange(limits.max);
        else if (event.key === "Enter") onReset();
        else return;
        event.preventDefault();
      }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.dataset.dragging = "";
        document.documentElement.dataset.ppDragging = "";
        drag.current = event.pointerId;
      }}
      onPointerMove={(event) => {
        if (drag.current !== event.pointerId) return;
        const { start, size, grip } = track(event.currentTarget);
        const pointer = vertical ? event.clientX : event.clientY;
        if (size > 0) onChange(clampFraction((pointer - start - grip / 2) / size, limits));
      }}
      onLostPointerCapture={(event) => {
        drag.current = null;
        delete event.currentTarget.dataset.dragging;
        delete document.documentElement.dataset.ppDragging;
      }}
      onDoubleClick={onReset}
    >
      <span aria-hidden="true" />
    </div>
  );
}
