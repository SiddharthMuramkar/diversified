"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const wide = "(min-width: 56rem) and (min-height: 44rem)";

export default function WorkbenchSplit({ tutor, widgets, narrow }: { tutor: ReactNode; widgets: ReactNode; narrow: boolean }) {
  const grid = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; left: number } | null>(null);
  const [bounds, setBounds] = useState({ width: 0, min: 0, max: 0 });
  const [preferred, setPreferred] = useState(.5);

  useEffect(() => {
    const element = grid.current;
    const divider = grip.current;
    if (!element || !divider) return;
    const media = matchMedia(wide);
    const measure = () => {
      if (narrow || !media.matches) return;
      const width = element.clientWidth - divider.offsetWidth;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const min = Math.min(20 * rem, width / 2);
      const max = Math.max(min, width - Math.min(22 * rem, width / 2));
      setBounds((previous) => previous.width === width && previous.min === min && previous.max === max ? previous : { width, min, max });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    media.addEventListener("change", measure);
    measure();
    return () => {
      observer.disconnect();
      media.removeEventListener("change", measure);
    };
  }, [narrow]);

  const { width, min, max } = bounds;
  const clamp = (value: number) => Math.max(min, Math.min(max, value));
  const left = clamp(width * preferred);
  const pct = (value: number, fallback: number) => width ? Math.round(100 * value / width) : fallback;
  const tutorPercent = pct(left, 50);
  const move = (value: number) => { if (width) setPreferred(clamp(value) / width); };
  const reset = () => setPreferred(.5);

  return (
    <div className="pw-grid" ref={grid} style={width ? { "--split-left": left + "px" } as CSSProperties : undefined}>
      {tutor}
      <div
        className="pw-splitter" ref={grip} role="separator" tabIndex={0}
        aria-orientation="vertical" aria-labelledby="pw-tutor-title" aria-controls="pw-tutor"
        aria-valuemin={pct(min, 0)} aria-valuemax={pct(max, 100)} aria-valuenow={tutorPercent}
        aria-valuetext={tutorPercent + "% Tutor, " + (100 - tutorPercent) + "% Widget workspace"}
        aria-describedby="pw-resize-help" title="Resize panes · Double-click to center"
        onKeyDown={(event) => {
          switch (event.key) {
            case "ArrowLeft": move(left - 36); break;
            case "ArrowRight": move(left + 36); break;
            case "Home": move(min); break;
            case "End": move(max); break;
            case "Enter": reset(); break;
            default: return;
          }
          event.preventDefault();
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.dataset.dragging = "";
          drag.current = { id: event.pointerId, x: event.clientX, left };
        }}
        onPointerMove={(event) => {
          if (drag.current?.id === event.pointerId) move(drag.current.left + event.clientX - drag.current.x);
        }}
        onLostPointerCapture={(event) => {
          drag.current = null;
          delete event.currentTarget.dataset.dragging;
        }}
        onDoubleClick={reset}
      ><span aria-hidden="true" /></div>
      <span id="pw-resize-help" className="visually-hidden">Arrow keys resize the panes. Home and End move to the limits. Enter resets the split.</span>
      {widgets}
    </div>
  );
}
