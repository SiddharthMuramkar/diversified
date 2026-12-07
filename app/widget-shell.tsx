import Link from "next/link";
import type { ComponentProps, CSSProperties } from "react";
import type { TopicLink } from "@/lib/site-nav";

/** Computes the `--range-pct` CSS variable so custom sliders paint their live filled track. */
export function rangeProgressStyle(
  value: unknown,
  min: unknown,
  max: unknown,
  style?: CSSProperties,
): CSSProperties {
  const num = Number(value);
  const low = Number(min ?? 0);
  const high = Number(max ?? 100);
  const span = high - low;
  const pct = Number.isFinite(num) && span > 0 ? Math.max(0, Math.min(100, ((num - low) / span) * 100)) : 0;
  return { ...style, "--range-pct": `${pct}%` } as CSSProperties;
}

// The frame every Widget sits in, inside a Lesson or anywhere else.
//
// The outer element is a size container named "widget", so the Widget's
// contents respond to the Widget's own width, not the screen's or the pane's.
// A container cannot restyle itself, so the surface, border and padding are
// on the inner element. The shell takes the width it is given, up to 760px;
// a landing slot lifts that maximum (`.widget-shell.landing-widget`).
export default function WidgetShell({ children, className, ...section }: ComponentProps<"section">) {
  return (
    <section {...section} className={className ? `widget-shell ${className}` : "widget-shell"}>
      <div className="widget">{children}</div>
    </section>
  );
}

// A Widget's eyebrow: the Topic that teaches its idea, as a link to that
// Topic (docs/WIDGETS.md §8). The same line on the landing page and in a Lesson.
export function WidgetTopic({ topicLink }: { topicLink: TopicLink }) {
  return (
    <Link className="widget-topic" href={topicLink.href}>
      Topic {topicLink.number} · {topicLink.title}
    </Link>
  );
}
