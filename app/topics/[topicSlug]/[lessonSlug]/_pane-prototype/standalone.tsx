// Throwaway prototype (#42). Entry for the single-file export: no server, no
// Tutor requests. `?viewport=1280x650` shows the same page in a frame of exactly
// that size, so the target viewports can be checked on any screen.
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Lesson } from "./model";
import PanePrototype from "./prototype";
import { viewports } from "./review";
import { readTuning } from "./tuning";

const query = new URLSearchParams(window.location.search);
const embedded = query.get("embedded") === "1" && window.parent !== window;
const outer = embedded ? window.parent : window;
const lesson: Lesson = query.get("lesson") === "when-a-sale-counts" ? "when-a-sale-counts" : "company-accounts";
const requested = new URLSearchParams(outer.location.search).get("viewport");
const viewport = viewports.find(([value]) => value === requested && value !== "window")?.[0] ?? "window";
const step = query.get("step");

/** Keep state in the URL. The framed copy keeps the outer URL in step too. */
function navigate(changes: Record<string, string | null>, reload: boolean) {
  for (const target of embedded ? [window, outer] : [window]) {
    const next = new URLSearchParams(target.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const url = target.location.pathname + (next.size ? "?" + next : "");
    if (!reload) target.history.replaceState(target.history.state, "", url);
    else if (target === outer) target.location.assign(url);
  }
}

function Frame({ size }: { size: string }) {
  const [width, height] = size.split("x").map(Number);
  const [scale, setScale] = useState(1);
  const [source] = useState(() => {
    const inner = new URLSearchParams(window.location.search);
    inner.delete("viewport");
    inner.set("embedded", "1");
    return window.location.pathname + "?" + inner;
  });
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerWidth - 24) / width, (window.innerHeight - 56) / height));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [width, height]);
  return (
    <div className="pp-frame">
      <p className="pp-frame-caption">
        Framed at {width} × {height} CSS px{scale < 1 ? `, drawn at ${Math.round(scale * 100)}% to fit this window` : ""}.{" "}
        <button type="button" onClick={() => navigate({ viewport: null }, true)}>Use the full window</button>
      </p>
      <div className="pp-frame-box" style={{ inlineSize: width * scale, blockSize: height * scale }}>
        <iframe title={`Prototype at ${width} by ${height}`} src={source} style={{ inlineSize: width, blockSize: height, transform: `scale(${scale})` }} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("prototype-root")!).render(
  viewport !== "window" && !embedded ? (
    <Frame size={viewport} />
  ) : (
    <PanePrototype
      lesson={lesson}
      initialTheme={query.get("theme") === "light" ? "light" : "dark"}
      initialTuning={readTuning(query)}
      initialStep={step !== null && Number.isInteger(Number(step)) && Number(step) >= 0 ? Number(step) : null}
      viewport={viewport}
      navigate={navigate}
    />
  ),
);
