// Throwaway prototype (#42). Everything the maintainer has to decide lives here
// as one object: it is mirrored to the URL, to CSS custom properties on <html>,
// and to the on-screen readout, so a review can end in concrete values.
import { springLinear } from "./spring";

export type Tuning = {
  siteBar: number; // rem — --pp-site-bar
  lessonBar: number; // rem — --pp-lesson-bar
  tutorWidth: number; // % of the workbench — opening split, also the divider reset target
  paneSplit: number; // % of the Widget column given to the top pane when two panes are open
  openMs: number; // --pp-open-ms
  closeMs: number; // --pp-close-ms
  openBounce: number; // spring bounce → --pp-spring-open
  closeBounce: number; // spring bounce → --pp-spring-close
  titleBar: number; // rem — --pp-title-bar
  icon: number; // rem — --pp-icon
  hit: number; // rem — --pp-hit
  grow: "scale" | "reveal";
  replace: "grow" | "crossfade";
  engine: "vt" | "css";
  motion: "system" | "reduce";
  replyDelay: number; // ms a fixture Tutor reply takes
};

export const defaultTuning: Tuning = {
  siteBar: 2.75,
  lessonBar: 2.75,
  tutorWidth: 40,
  paneSplit: 50,
  openMs: 400,
  closeMs: 280,
  openBounce: 0.15,
  closeBounce: 0,
  titleBar: 2.75,
  icon: 1,
  hit: 2.75,
  grow: "scale",
  replace: "grow",
  engine: "vt",
  motion: "system",
  replyDelay: 700,
};

export type RangeField = {
  key: { [K in keyof Tuning]: Tuning[K] extends number ? K : never }[keyof Tuning];
  label: string;
  min: number;
  max: number;
  step: number;
  unit: "rem" | "%" | "ms" | "";
  group: "Frame" | "Split" | "Motion" | "Pane chrome" | "Fixture";
  property?: string;
};

export const rangeFields: RangeField[] = [
  { key: "siteBar", label: "Site bar height", min: 2.25, max: 3.5, step: 0.05, unit: "rem", group: "Frame", property: "--pp-site-bar" },
  { key: "lessonBar", label: "Lesson bar height", min: 2.25, max: 3.5, step: 0.05, unit: "rem", group: "Frame", property: "--pp-lesson-bar" },
  { key: "tutorWidth", label: "Tutor opening width", min: 30, max: 55, step: 1, unit: "%", group: "Split" },
  { key: "paneSplit", label: "Top pane share (two panes)", min: 35, max: 65, step: 1, unit: "%", group: "Split" },
  { key: "openMs", label: "Open duration", min: 200, max: 700, step: 10, unit: "ms", group: "Motion", property: "--pp-open-ms" },
  { key: "openBounce", label: "Open spring bounce", min: 0, max: 0.45, step: 0.05, unit: "", group: "Motion", property: "--pp-spring-open" },
  { key: "closeMs", label: "Close duration", min: 150, max: 500, step: 10, unit: "ms", group: "Motion", property: "--pp-close-ms" },
  { key: "closeBounce", label: "Close spring bounce", min: 0, max: 0.45, step: 0.05, unit: "", group: "Motion", property: "--pp-spring-close" },
  { key: "titleBar", label: "Pane title bar height", min: 2.25, max: 3.25, step: 0.05, unit: "rem", group: "Pane chrome", property: "--pp-title-bar" },
  { key: "icon", label: "Icon size", min: 0.875, max: 1.25, step: 0.0625, unit: "rem", group: "Pane chrome", property: "--pp-icon" },
  { key: "hit", label: "Icon hit area", min: 2, max: 3, step: 0.05, unit: "rem", group: "Pane chrome", property: "--pp-hit" },
  { key: "replyDelay", label: "Fixture reply delay", min: 0, max: 2000, step: 100, unit: "ms", group: "Fixture" },
];

export const choiceFields = [
  { key: "engine", label: "Motion engine", options: [["vt", "View Transitions"], ["css", "CSS fallback (no View Transitions)"]] },
  { key: "grow", label: "Opening pane", options: [["scale", "Scales up from the marker"], ["reveal", "Is revealed (clipped) from the marker"]] },
  { key: "replace", label: "Replacement", options: [["grow", "Grows from the marker"], ["crossfade", "Crossfades in place"]] },
  { key: "motion", label: "Reduced motion", options: [["system", "Follow the system setting"], ["reduce", "Simulate reduced motion"]] },
] as const satisfies readonly { key: keyof Tuning; label: string; options: readonly (readonly [string, string])[] }[];

export function readTuning(query: URLSearchParams): Tuning {
  const tuning: Tuning = { ...defaultTuning };
  for (const field of rangeFields) {
    const raw = query.get(field.key);
    if (raw === null) continue;
    const value = Number(raw);
    if (Number.isFinite(value)) tuning[field.key] = Math.min(field.max, Math.max(field.min, value));
  }
  for (const field of choiceFields) {
    const raw = query.get(field.key);
    const option = field.options.find(([value]) => value === raw);
    if (option) (tuning as Record<string, unknown>)[field.key] = option[0];
  }
  return tuning;
}

/** Only values that differ from the defaults go in the URL. */
export function writeTuning(query: URLSearchParams, tuning: Tuning) {
  for (const key of Object.keys(defaultTuning) as (keyof Tuning)[]) {
    if (tuning[key] === defaultTuning[key]) query.delete(key);
    else query.set(key, String(tuning[key]));
  }
}

export function tuningProperties(tuning: Tuning): Record<string, string> {
  return {
    "--pp-site-bar": tuning.siteBar + "rem",
    "--pp-lesson-bar": tuning.lessonBar + "rem",
    "--pp-title-bar": tuning.titleBar + "rem",
    "--pp-icon": tuning.icon + "rem",
    "--pp-hit": tuning.hit + "rem",
    "--pp-open-ms": tuning.openMs + "ms",
    "--pp-close-ms": tuning.closeMs + "ms",
    "--pp-spring-open": springLinear(tuning.openBounce),
    "--pp-spring-close": springLinear(tuning.closeBounce),
  };
}

export function formatValue(field: RangeField, value: number): string {
  if (field.unit === "rem") return `${value}rem (${Math.round(value * 16 * 100) / 100}px at a 16px root)`;
  if (field.unit === "") return String(value);
  return value + field.unit;
}

/** The values a production ticket has to carry over, as plain text. */
export function tuningReport(tuning: Tuning, measured: { header: number; viewport: string; layout: string }): string {
  return [
    `Viewport ${measured.viewport} (${measured.layout})`,
    `Header above the workspace: ${measured.header}px`,
    `--pp-site-bar: ${tuning.siteBar}rem`,
    `--pp-lesson-bar: ${tuning.lessonBar}rem`,
    `Tutor opening width: ${tuning.tutorWidth}%`,
    `Widget panes opening split: ${tuning.paneSplit} / ${100 - tuning.paneSplit}`,
    `--pp-open-ms: ${tuning.openMs}ms`,
    `--pp-spring-open (bounce ${tuning.openBounce}): ${springLinear(tuning.openBounce)}`,
    `--pp-close-ms: ${tuning.closeMs}ms`,
    `--pp-spring-close (bounce ${tuning.closeBounce}): ${springLinear(tuning.closeBounce)}`,
    `--pp-title-bar: ${tuning.titleBar}rem`,
    `--pp-icon: ${tuning.icon}rem`,
    `--pp-hit: ${tuning.hit}rem`,
    `Opening pane: ${tuning.grow}; replacement: ${tuning.replace}; engine: ${tuning.engine}`,
  ].join("\n");
}
