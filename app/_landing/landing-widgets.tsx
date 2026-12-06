import type { ComponentType } from "react";
import { landingWidgetSlots, type LandingWidgetId } from "@/lib/landing";
import BasisPointsWidget from "./basis-points-widget";
import CompoundGrowthWidget from "./compound-growth-widget";
import DiversificationWidget from "./diversification-widget";
import PresentValueWidget from "./present-value-widget";
import type { TopicLink } from "@/lib/site-nav";

// The Widget for each landing slot. Typed by slot id, so a slot without a Widget
// fails the type check.
const WIDGETS: Record<LandingWidgetId, ComponentType<{ topicLink: TopicLink }>> = {
  "present-value": PresentValueWidget,
  "compound-growth": CompoundGrowthWidget,
  "basis-points": BasisPointsWidget,
  diversification: DiversificationWidget,
};

// The four Widget slots of the landing page. The page only places this
// component, so the Widgets can change without the page being edited.
//
// Each slot is a list item that is its own size container (`landing-widget`),
// and the Widget inside it is the shared Widget shell, a size container named
// `widget` of the same width: a landing Widget has no maximum of its own. The
// slot's Topic is read from the Topic catalogue here, on the server, and
// handed to the client Widget as a plain prop.
export default function LandingWidgets() {
  return (
    <ul className="landing-widgets">
      {landingWidgetSlots().map((slot) => {
        const Widget = WIDGETS[slot.id];
        return (
          <li key={slot.id} className="landing-widget-slot" data-widget={slot.id}>
            <Widget topicLink={slot.topicLink} />
          </li>
        );
      })}
    </ul>
  );
}
