// Throwaway prototype (#42). Fixture Tutor replies and learner steps for both
// pilot Lessons. Every figure is read from the reviewed Trent data or Lesson 2's
// approved hypothetical ₹100 order; nothing here is typed in by hand.
// The Tutor copy never claims a pane changed: the app decides, and says so in the marker.
import { formatCrore, getTrentStatement } from "@/lib/pilot/trent-accounts";
import { formatRupees, getHypotheticalSaleScenario } from "@/lib/pilot/trent-revenue";
import type { Event, Lesson, State, TutorAction } from "./model";

export type UiAction = "open-notes";
export type Step =
  | { kind: "tutor"; title: string; question: string; answer: string[]; action: TutorAction }
  | { kind: "learner"; title: string; hint: string; perform: (state: State) => Event | UiAction | null; matches: (event: Event | UiAction) => boolean };

export type LessonFixture = {
  title: string;
  topic: string;
  position: string;
  minutes: number;
  guideTitle: string;
  guide: string[];
  placeholder: string;
  steps: Step[];
};

const balance = getTrentStatement("balance", "2026").totals;
const income = getTrentStatement("income", "2026").totals;
const incomePrior = getTrentStatement("income", "2025").totals;
const cash = getTrentStatement("cash", "2026").totals;
const deliveryFirst = getHypotheticalSaleScenario("delivery-31-mar-payment-2-apr");
const paymentFirst = getHypotheticalSaleScenario("delivery-2-apr-payment-30-mar");

const sharedTail = (pinned: string): Step[] => [
  {
    kind: "tutor",
    title: "Tutor suggests pinning the top view",
    question: "I’d like to keep this view for later.",
    answer: ["Pin it. A Pinned view is saved to your Saved notes and stays fixed, so you can change the live Widget and compare the two."],
    action: { type: "suggest-pin", pane: "top" },
  },
  {
    kind: "learner",
    title: "You pin the top view",
    hint: "Use the pin icon in the top pane’s title bar (or the prompt in the pane). The view is saved as a note and appears as a Pinned view below.",
    perform: (state) => (state.panes[0]?.content.kind === "live" ? { type: "pin", paneKey: state.panes[0].key } : null),
    matches: (event) => event !== "open-notes" && event.type === "pin",
  },
  {
    kind: "tutor",
    title: "Tutor asks before closing your Pinned view",
    question: "What should I look at next?",
    answer: [pinned],
    action: { type: "fold-away", pane: "bottom" },
  },
  {
    kind: "learner",
    title: "You answer “Close it” or “Keep it”",
    hint: "Answer under the Tutor message. Either way the note stays in Saved notes.",
    perform: (state) => {
      const turn = state.turns.find((entry) => entry.closeQuestion?.answer === "pending");
      return turn ? { type: "answer-close", turnId: turn.id, answer: "close" } : null;
    },
    matches: (event) => event !== "open-notes" && event.type === "answer-close",
  },
  {
    kind: "learner",
    title: "You open Saved notes",
    hint: "Use “Saved notes” in the Lesson bar. The side panel sits over the Widget column and the Tutor stays usable. Escape closes it.",
    perform: () => "open-notes",
    matches: (event) => event === "open-notes",
  },
  {
    kind: "learner",
    title: "You open a note beside the live Widget",
    hint: "In the side panel, add a line of your own if you like, then choose “Open beside”.",
    perform: (state) => (state.notes[0] ? { type: "open-note", noteId: state.notes[0].id } : null),
    matches: (event) => event !== "open-notes" && event.type === "open-note",
  },
  {
    kind: "learner",
    title: "You close a pane",
    hint: "Use the close icon in a pane’s title bar. The other pane takes the full height.",
    perform: (state) => {
      const pane = state.panes[state.panes.length - 1];
      return pane ? { type: "close", paneKey: pane.key } : null;
    },
    matches: (event) => event !== "open-notes" && event.type === "close",
  },
];

const offerStep: Step = {
  kind: "learner",
  title: "You accept or decline the offer",
  hint: "The pane you changed was not replaced. Choose “Accept” or “Decline” in that pane.",
  perform: (state) => {
    const pane = state.panes.find((entry) => entry.offer);
    return pane ? { type: "accept-offer", paneKey: pane.key } : null;
  },
  matches: (event) => event !== "open-notes" && (event.type === "accept-offer" || event.type === "decline-offer"),
};

export const fixtures: Record<Lesson, LessonFixture> = {
  "company-accounts": {
    title: "What do a company’s accounts tell you?",
    topic: "Numbers and stats",
    position: "Topic 1 · Lesson 1",
    minutes: 25,
    guideTitle: "Lesson guide · Trent Limited (FY 2025–26 and FY 2024–25)",
    guide: [
      "Trent earned a profit in FY 2025–26, yet it ended the year with less cash. That can be true without a contradiction: the three financial statements answer different questions about the same business.",
      "Start with the balance sheet beside this chat. It is a snapshot of one date, 31 March 2026.",
    ],
    placeholder: "Ask about Trent’s accounts",
    steps: [
      {
        kind: "tutor",
        title: "Tutor opens Balance check below",
        question: "I have no idea what this means.",
        answer: [
          "That’s a fair place to start. Leave the full table for a moment and hold on to one sentence: everything a company owns was paid for either with money it owes or with its owners’ money.",
          `For Trent on 31 March 2026 that sentence reads ${formatCrore(balance.assets)} of assets = ${formatCrore(balance.liabilities)} of liabilities + ${formatCrore(balance.equity)} of equity. Check that the two sides match, then try the earlier year.`,
        ],
        action: { type: "open", sel: { type: "balance-check", year: "2026" } },
      },
      {
        kind: "tutor",
        title: "Tutor replaces the untouched bottom pane with Cash walk",
        question: "OK, that balances. But if Trent made a profit, why did its cash go down?",
        answer: [
          `Because profit and cash are counted in different statements. Profit of ${formatCrore(income.totalProfit)} measures what Trent earned over the year. It is not a count of the cash that arrived.`,
          `Follow the cash itself. Trent opened the year with ${formatCrore(cash.openingCash)}. Operations brought in ${formatCrore(cash.operating, { signed: true })}, investing took ${formatCrore(cash.investing, { signed: true })} and financing took ${formatCrore(cash.financing, { signed: true })}. After a small exchange effect it closed with ${formatCrore(cash.closingCash)}, the same cash the balance sheet shows.`,
        ],
        action: { type: "replace", pane: "bottom", sel: { type: "cash-walk", year: "2026" } },
      },
      {
        kind: "learner",
        title: "You change the top Widget",
        hint: "In the top pane, switch the statement (for example to Cash flow statement) or choose Compare years.",
        perform: (state) => {
          const pane = state.panes[0];
          if (!pane || pane.content.kind !== "live" || pane.content.sel.type !== "statements") return null;
          return { type: "edit", paneKey: pane.key, sel: { ...pane.content.sel, statement: pane.content.sel.statement === "cash" ? "income" : "cash" } };
        },
        matches: (event) => event !== "open-notes" && event.type === "edit",
      },
      {
        kind: "tutor",
        title: "Tutor offers Year compare for the pane you changed",
        question: "Can I see just revenue and profit, for both years?",
        answer: [
          `Yes. Those two lines carry the income statement: revenue of ${formatCrore(income.revenue)} and total profit of ${formatCrore(income.totalProfit)} for FY 2025–26, against ${formatCrore(incomePrior.revenue)} and ${formatCrore(incomePrior.totalProfit)} the year before.`,
          "Revenue is what Trent sold. Profit is what was left after every cost. Both grew, and neither tells you how much cash Trent held.",
        ],
        action: { type: "replace", pane: "top", sel: { type: "lines", statement: "income", lines: ["revenue", "total-profit"], years: "both", change: true } },
      },
      offerStep,
      {
        kind: "tutor",
        title: "Tutor folds away the untouched bottom pane",
        question: "That makes sense now.",
        answer: ["Good. You have the two ideas this Lesson turns on: a balance sheet balances on one date, and cash moves for reasons profit does not show."],
        action: { type: "fold-away", pane: "bottom" },
      },
      ...sharedTail("Next, read the cash flow statement on its own, from the top line down to closing cash, and say what each line adds or takes away."),
    ],
  },
  "when-a-sale-counts": {
    title: "When does a sale count?",
    topic: "Numbers and stats",
    position: "Topic 1 · Lesson 2",
    minutes: 30,
    guideTitle: "Lesson guide · Trent Limited (FY 2025–26 consolidated)",
    guide: [
      "A customer can pay on a different day from the one they receive their goods. For the ordinary goods sales studied here, Trent’s reporting policy turns on when the customer gains control of the goods.",
      "The order in the Widget is hypothetical: ₹100, in rupees, around a 31 March cutoff. The policy and the annual report are real.",
    ],
    placeholder: "Ask about sales, payment or merchandise cost",
    steps: [
      {
        kind: "tutor",
        title: "Tutor opens a breakdown below",
        question: "I don’t get why the payment date doesn’t decide it.",
        answer: [
          "Look at what the customer has, not at when the money moves. Under Trent’s policy an ordinary goods sale counts when control of the goods passes, which in this example is delivery.",
          `In this hypothetical ₹100 order the goods are delivered on ${deliveryFirst.deliveryDate} and paid for on ${deliveryFirst.paymentDate}. So ${formatRupees(deliveryFirst.revenueAtCutoffRupees)} of revenue counts in March, and at the cutoff the customer still owes ${formatRupees(deliveryFirst.receivableAtCutoffRupees)}: a trade receivable.`,
        ],
        action: {
          type: "open",
          sel: { type: "sale-composed", scenarioId: deliveryFirst.id, blocks: [{ kind: "event-order" }, { kind: "timeline" }, { kind: "readout", output: "receivable" }] },
        },
      },
      {
        kind: "tutor",
        title: "Tutor replaces the untouched bottom pane",
        question: "And if the customer pays before the goods arrive?",
        answer: [
          `Then the cash arrives first and the sale waits. With payment on ${paymentFirst.paymentDate} and delivery on ${paymentFirst.deliveryDate}, Trent holds ${formatRupees(paymentFirst.receiptAtCutoffRupees)} at the cutoff for goods it has not delivered.`,
          `That is an advance of ${formatRupees(paymentFirst.advanceAtCutoffRupees)}, a liability, with ${formatRupees(paymentFirst.revenueAtCutoffRupees)} of March revenue.`,
        ],
        action: {
          type: "replace",
          pane: "bottom",
          sel: {
            type: "sale-composed",
            scenarioId: paymentFirst.id,
            blocks: [{ kind: "event-order" }, { kind: "group", children: [{ kind: "readout", output: "advance" }, { kind: "readout", output: "revenue" }] }],
          },
        },
      },
      {
        kind: "learner",
        title: "You change the top Widget",
        hint: "In the top pane, choose a different delivery and payment combination.",
        perform: (state) => {
          const pane = state.panes[0];
          if (!pane || pane.content.kind !== "live" || pane.content.sel.type !== "sale-timing") return null;
          const next = pane.content.sel.scenarioId === "delivery-31-mar-payment-30-mar" ? "delivery-31-mar-payment-2-apr" : "delivery-31-mar-payment-30-mar";
          return { type: "edit", paneKey: pane.key, sel: { ...pane.content.sel, scenarioId: next } };
        },
        matches: (event) => event !== "open-notes" && event.type === "edit",
      },
      {
        kind: "tutor",
        title: "Tutor offers the pay-first order for the pane you changed",
        question: "Show me everything for the pay-first order.",
        answer: [
          `Here is the whole of it for payment on ${paymentFirst.paymentDate} and delivery on ${paymentFirst.deliveryDate}: the order of events, the position at the cutoff and what happens in April.`,
          paymentFirst.laterEvent,
        ],
        action: { type: "replace", pane: "top", sel: { type: "sale-timing", scenarioId: paymentFirst.id } },
      },
      offerStep,
      {
        kind: "tutor",
        title: "Tutor folds away the untouched bottom pane",
        question: "Got it.",
        answer: ["Good. The rule to keep: delivery decides when the sale counts. Payment only decides whether Trent is owed money or owes goods at the cutoff."],
        action: { type: "fold-away", pane: "bottom" },
      },
      ...sharedTail("Next, keep delivery on 31 March and move only the payment date. Watch which lines change at the cutoff and which stay where they are."),
    ],
  },
};

// A signed amount must not break between its sign and the rupee symbol.
const joinSigns = (text: string) => text.replace(/([−+])₹/g, "$1\u2060₹");
for (const fixture of Object.values(fixtures)) {
  for (const step of fixture.steps) if (step.kind === "tutor") step.answer = step.answer.map(joinSigns);
}

export const endOfScript: string[] = ["That is the end of the fixture script for this Lesson. Use “Restart” in the review bar to play it again."];
