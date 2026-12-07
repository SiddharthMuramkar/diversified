// Throwaway prototype (#42). A deliberately small stand-in for the pane rules in
// spec #41, enough to click through the flow. It is not the production workbench
// state module and nothing in production imports it.
import { resolveTrentStatementView } from "@/lib/pilot/statement-widget";
import { TRENT_ISSUER, getTrentStatement, type TrentStatementKey, type TrentYear } from "@/lib/pilot/trent-accounts";
import { TRENT_REVENUE_FILING, getHypotheticalSaleScenario, type SaleCutoffScenarioId } from "@/lib/pilot/trent-revenue";

export type Lesson = "company-accounts" | "when-a-sale-counts";
export type SaleReadout = "revenue" | "receipt" | "receivable" | "advance";
export type SaleLeaf = { kind: "event-order" } | { kind: "timeline" } | { kind: "readout"; output: SaleReadout };
export type SaleBlock = SaleLeaf | { kind: "group"; children: SaleLeaf[] };

/** What a Widget pane shows. Learner inputs (statement, years, scenario) sit beside the selection. */
export type WidgetSel =
  | { type: "statements"; statement: TrentStatementKey; compareYears: boolean }
  | { type: "balance-check"; year: TrentYear }
  | { type: "cash-walk"; year: TrentYear }
  | { type: "lines"; statement: TrentStatementKey; lines: string[]; years: "one" | "both"; change: boolean }
  | { type: "sale-timing"; scenarioId: SaleCutoffScenarioId }
  | { type: "sale-composed"; scenarioId: SaleCutoffScenarioId; blocks: SaleBlock[] };

export type Content = { kind: "live"; sel: WidgetSel; changed: boolean } | { kind: "pinned"; noteId: string };
export type Offer = { content: Content; turnId?: string; mode: "replace" | "open" };
export type Pane = { key: string; content: Content; offer?: Offer; pinPrompt?: boolean; openedBy?: string };
export type Note = { id: string; sel: WidgetSel; line: string };
export type MarkerTone = "opened" | "replaced" | "folded" | "offered" | "asked" | "suggested" | "ignored";
export type Marker = { tone: MarkerTone; label: string; paneKey?: string };
export type Turn = {
  id: string;
  question: string;
  answer: string[] | null;
  marker?: Marker;
  closeQuestion?: { paneKey: string; title: string; answer: "pending" | "closed" | "kept" };
};

export type TutorAction =
  | { type: "open"; pane?: "top" | "bottom"; sel: WidgetSel }
  | { type: "replace"; pane: "top" | "bottom"; sel: WidgetSel }
  | { type: "fold-away"; pane: "top" | "bottom" }
  | { type: "suggest-pin"; pane: "top" | "bottom" }
  | null;

export type State = {
  lesson: Lesson;
  panes: Pane[]; // index 0 is the top pane, index 1 the bottom pane
  notes: Note[]; // newest first
  turns: Turn[];
  closed: string[]; // Widgets the learner closed in this session
  cardOffer?: Offer; // an offer held by the "Widget closed" card
  seq: number;
  announcement: string;
  notice: string;
};

export type Event =
  | { type: "ask"; question: string }
  | { type: "reply"; answer: string[]; action: TutorAction }
  | { type: "edit"; paneKey: string; sel: WidgetSel }
  | { type: "close"; paneKey: string }
  | { type: "pin"; paneKey: string }
  | { type: "accept-offer"; paneKey: string | null }
  | { type: "decline-offer"; paneKey: string | null }
  | { type: "answer-close"; turnId: string; answer: "close" | "keep" }
  | { type: "dismiss-pin-prompt"; paneKey: string }
  | { type: "open-note"; noteId: string }
  | { type: "note-line"; noteId: string; line: string }
  | { type: "delete-note"; noteId: string }
  | { type: "reopen" };

export const NOTE_LIMIT = 50;
export const NOTE_LINE_LIMIT = 140;

export function openingSel(lesson: Lesson): WidgetSel {
  return lesson === "company-accounts"
    ? { type: "statements", statement: "balance", compareYears: false }
    : { type: "sale-timing", scenarioId: "delivery-31-mar-payment-2-apr" };
}

export function initialState(lesson: Lesson, notes: Note[] = []): State {
  const seq = notes.reduce((highest, note) => Math.max(highest, Number(note.id.slice(1)) || 0), 1);
  return {
    lesson,
    panes: [{ key: "p1", content: { kind: "live", sel: openingSel(lesson), changed: false } }],
    notes,
    turns: [],
    closed: [],
    seq,
    announcement: "",
    notice: "",
  };
}

export function widgetTitle(sel: WidgetSel): string {
  switch (sel.type) {
    case "statements": return "Trent’s statements";
    case "balance-check": return "Balance check";
    case "cash-walk": return "Cash walk";
    case "lines": return sel.change ? "Year compare" : "Statement lines";
    case "sale-timing": return "Sale timing";
    case "sale-composed": return "Sale timing breakdown";
  }
}

/** Which Widget this is, ignoring the learner's inputs. */
export function widgetKey(sel: WidgetSel): string {
  if (sel.type === "lines") return ["lines", sel.statement, sel.lines.join("+"), sel.years, sel.change].join("|");
  if (sel.type === "sale-composed") return "sale-composed|" + JSON.stringify(sel.blocks);
  return sel.type;
}

const selKey = (sel: WidgetSel) => JSON.stringify(sel);
const pdfPage = (label: string) => label.match(/PDF pp?\. [\d, /p.]+\d/)?.[0] ?? "";

/** Automatic note caption: company · statement or scenario · year or years · source page. */
export function captionFor(sel: WidgetSel): string {
  if (sel.type === "sale-timing" || sel.type === "sale-composed") {
    const scenario = getHypotheticalSaleScenario(sel.scenarioId);
    return [TRENT_ISSUER + " policy", "Hypothetical ₹100 order", scenario.label, scenario.cutoffLabel, pdfPage(TRENT_REVENUE_FILING.sources.policy.label)].join(" · ");
  }
  if (sel.type === "cash-walk") {
    const cash = getTrentStatement("cash", sel.year);
    const balance = getTrentStatement("balance", sel.year);
    return [TRENT_ISSUER, "Cash walk", cash.periodLabel, pdfPage(cash.sourceLabel) + " and " + pdfPage(balance.sourceLabel)].join(" · ");
  }
  if (sel.type === "balance-check") {
    const balance = getTrentStatement("balance", sel.year);
    return [TRENT_ISSUER, "Balance check", balance.periodLabel, pdfPage(balance.sourceLabel)].join(" · ");
  }
  const compareYears = sel.type === "statements" ? sel.compareYears : sel.years === "both";
  const view = resolveTrentStatementView({ statement: sel.statement, compareYears });
  const name = sel.type === "statements" ? view.title : `${view.title} · ${widgetTitle(sel)}`;
  return [TRENT_ISSUER, name, view.periodLabel, pdfPage(view.sourceLabel)].join(" · ");
}

export function paneTitle(state: State, pane: Pane): string {
  return widgetTitle(paneSel(state, pane));
}

export function paneSel(state: State, pane: Pane): WidgetSel {
  if (pane.content.kind === "live") return pane.content.sel;
  const id = pane.content.noteId;
  return state.notes.find((note) => note.id === id)?.sel ?? openingSel(state.lesson);
}

const contentSel = (state: State, content: Content): WidgetSel =>
  content.kind === "live" ? content.sel : state.notes.find((note) => note.id === content.noteId)?.sel ?? openingSel(state.lesson);

export function offerTitle(state: State, offer: Offer): string {
  const title = widgetTitle(contentSel(state, offer.content));
  return offer.content.kind === "pinned" ? `your Pinned view of ${title}` : title;
}

const where = (index: number, count: number) => (count < 2 ? "" : index === 0 ? " above" : " below");

function setMarker(turns: Turn[], turnId: string | undefined, marker: Marker | undefined, extra: Partial<Turn> = {}): Turn[] {
  return turns.map((turn) => (turn.id === turnId ? { ...turn, marker: marker ?? turn.marker, ...extra } : turn));
}

function applyAction(state: State, turnId: string, action: Exclude<TutorAction, null>): State {
  const panes = state.panes;
  const fresh = (content: Content): Pane => ({ key: "p" + (state.seq + 1), content, openedBy: turnId });
  const seq = state.seq + 1;
  const mark = (marker: Marker, next: Partial<State>, extra: Partial<Turn> = {}): State => ({
    ...state,
    ...next,
    turns: setMarker(state.turns, turnId, marker, extra),
  });

  if (action.type === "open" || action.type === "replace") {
    const content: Content = { kind: "live", sel: action.sel, changed: false };
    const title = widgetTitle(action.sel);
    const requested = action.pane === "top" ? 0 : 1;
    const target = panes.length === 2 ? requested : action.type === "replace" && panes[requested] ? requested : -1;

    if (target === -1) {
      const offered = state.closed.includes(widgetKey(action.sel));
      if (panes.length === 0) {
        if (offered) {
          return mark({ tone: "offered", label: "Offered" }, { cardOffer: { content, turnId, mode: "open" }, announcement: `The Tutor suggests ${title}. Nothing opened.` });
        }
        const pane = fresh(content);
        return mark({ tone: "opened", label: "Opened", paneKey: pane.key }, { panes: [pane], seq, announcement: `The Tutor opened ${title}.` });
      }
      if (offered) {
        const withOffer = panes.map((pane, index) => (index === 0 ? { ...pane, offer: { content, turnId, mode: "open" as const } } : pane));
        return mark({ tone: "offered", label: "Offered below", paneKey: panes[0].key }, { panes: withOffer, announcement: `The Tutor suggests opening ${title} below. Nothing opened, because you closed it earlier.` });
      }
      const pane = fresh(content);
      return mark({ tone: "opened", label: "Opened below", paneKey: pane.key }, { panes: [...panes, pane], seq, announcement: `The Tutor opened ${title} below.` });
    }

    const current = panes[target];
    if (current.content.kind === "live" && selKey(current.content.sel) === selKey(action.sel)) {
      return mark({ tone: "ignored", label: "Already showing", paneKey: current.key }, { announcement: "" });
    }
    if (current.content.kind === "live" && !current.content.changed) {
      const pane = fresh(content);
      return mark(
        { tone: "replaced", label: "Replaced" + where(target, panes.length), paneKey: pane.key },
        { panes: panes.map((entry, index) => (index === target ? pane : entry)), seq, announcement: `The Tutor replaced the ${target === 0 ? "top" : "bottom"} Widget with ${title}.` },
      );
    }
    const kept = current.content.kind === "pinned" ? "Your Pinned view" : "The Widget you changed";
    return mark(
      { tone: "offered", label: "Offered" + where(target, panes.length), paneKey: current.key },
      { panes: panes.map((entry, index) => (index === target ? { ...entry, offer: { content, turnId, mode: "replace" as const } } : entry)), announcement: `The Tutor suggests ${title}. ${kept} is unchanged.` },
    );
  }

  const index = action.pane === "top" ? 0 : 1;
  const current = panes[index];
  if (!current) return mark({ tone: "ignored", label: "Nothing to change" }, { announcement: "" });
  const title = paneTitle(state, current);

  if (action.type === "suggest-pin") {
    if (current.content.kind !== "live") return mark({ tone: "ignored", label: "Nothing to pin" }, { announcement: "" });
    return mark(
      { tone: "suggested", label: "Suggested a pin", paneKey: current.key },
      { panes: panes.map((entry) => (entry === current ? { ...entry, pinPrompt: true } : entry)), announcement: `The Tutor suggests pinning ${title}.` },
    );
  }

  if (current.content.kind === "live" && !current.content.changed) {
    return mark(
      { tone: "folded", label: "Folded away", paneKey: current.key },
      { panes: panes.filter((entry) => entry !== current), announcement: `The Tutor folded away ${title}.` },
    );
  }
  const subject = current.content.kind === "pinned" ? `your Pinned view of ${title}` : `${title}, which you changed`;
  return mark(
    { tone: "asked", label: "Asked first", paneKey: current.key },
    { announcement: `The Tutor asks whether to close ${subject}.` },
    { closeQuestion: { paneKey: current.key, title: subject, answer: "pending" } },
  );
}

function showPinned(state: State, noteId: string, seq: number): Pick<State, "panes" | "seq"> & { placed: "pane" | "offer" } {
  const content: Content = { kind: "pinned", noteId };
  const pane: Pane = { key: "p" + (seq + 1), content };
  const [top, bottom] = state.panes;
  if (!top) return { panes: [pane], seq: seq + 1, placed: "pane" };
  if (!bottom) return { panes: [top, pane], seq: seq + 1, placed: "pane" };
  if (bottom.content.kind === "live" && bottom.content.changed) {
    return { panes: [top, { ...bottom, offer: { content, mode: "replace" } }], seq, placed: "offer" };
  }
  return { panes: [top, pane], seq: seq + 1, placed: "pane" };
}

const settleQuestions = (turns: Turn[], gone: string[]): Turn[] =>
  turns.map((turn) =>
    turn.closeQuestion?.answer === "pending" && gone.includes(turn.closeQuestion.paneKey)
      ? { ...turn, closeQuestion: { ...turn.closeQuestion, answer: "closed" as const } }
      : turn,
  );

export function reduce(state: State, event: Event): State {
  const base = { ...state, notice: "" };
  switch (event.type) {
    case "ask":
      return { ...base, seq: state.seq + 1, turns: [...state.turns, { id: "t" + (state.seq + 1), question: event.question, answer: null }] };

    case "reply": {
      const pending = state.turns.find((turn) => turn.answer === null);
      if (!pending) return state;
      const answered: State = { ...base, announcement: "", turns: state.turns.map((turn) => (turn === pending ? { ...turn, answer: event.answer } : turn)) };
      return event.action ? applyAction(answered, pending.id, event.action) : answered;
    }

    case "edit":
      return {
        ...base,
        panes: state.panes.map((pane) => (pane.key === event.paneKey ? { ...pane, content: { kind: "live", sel: event.sel, changed: true } } : pane)),
      };

    case "close": {
      const pane = state.panes.find((entry) => entry.key === event.paneKey);
      if (!pane) return state;
      const key = pane.content.kind === "live" ? widgetKey(pane.content.sel) : null;
      return {
        ...base,
        panes: state.panes.filter((entry) => entry !== pane),
        closed: key && !state.closed.includes(key) ? [...state.closed, key] : state.closed,
        turns: settleQuestions(state.turns, [pane.key]),
        announcement: `${paneTitle(state, pane)} closed.`,
      };
    }

    case "pin": {
      const index = state.panes.findIndex((entry) => entry.key === event.paneKey);
      const pane = state.panes[index];
      if (!pane || pane.content.kind !== "live") return state;
      if (state.notes.length >= NOTE_LIMIT) {
        return { ...base, notice: `Saved notes holds ${NOTE_LIMIT} notes. Delete one to pin another view.`, announcement: "Saved notes is full. Nothing was pinned." };
      }
      const note: Note = { id: "n" + (state.seq + 1), sel: structuredClone(pane.content.sel), line: "" };
      const cleared: State = {
        ...base,
        seq: state.seq + 1,
        notes: [note, ...state.notes],
        panes: state.panes.map((entry) => (entry === pane ? { ...entry, pinPrompt: false } : entry)),
      };
      if (index !== 0) return { ...cleared, announcement: "Saved to Saved notes. The pane is unchanged." };
      const shown = showPinned(cleared, note.id, cleared.seq);
      return {
        ...cleared,
        panes: shown.panes,
        seq: shown.seq,
        announcement: shown.placed === "pane" ? "Saved to Saved notes. Your Pinned view is in the bottom pane." : "Saved to Saved notes. The bottom pane holds a Widget you changed, so the Pinned view is offered there.",
      };
    }

    case "accept-offer": {
      const holder = event.paneKey === null ? null : state.panes.find((entry) => entry.key === event.paneKey);
      const offer = holder ? holder.offer : state.cardOffer;
      if (!offer) return state;
      const pane: Pane = { key: "p" + (state.seq + 1), content: offer.content, openedBy: offer.turnId };
      const index = holder ? state.panes.indexOf(holder) : -1;
      const panes = !holder
        ? [pane]
        : offer.mode === "open"
          ? [...state.panes.map((entry) => (entry === holder ? { ...entry, offer: undefined } : entry)), pane].slice(0, 2)
          : state.panes.map((entry) => (entry === holder ? pane : entry));
      const opened = !holder || offer.mode === "open";
      const key = offer.content.kind === "live" ? widgetKey(offer.content.sel) : null;
      return {
        ...base,
        seq: state.seq + 1,
        panes,
        cardOffer: holder ? state.cardOffer : undefined,
        closed: state.closed.filter((entry) => entry !== key),
        turns: setMarker(
          settleQuestions(state.turns, holder && offer.mode === "replace" ? [holder.key] : []),
          offer.turnId,
          { tone: opened ? "opened" : "replaced", label: opened ? "Opened" + (holder ? " below" : "") : "Replaced" + where(index, state.panes.length), paneKey: pane.key },
        ),
        announcement: `${offerTitle(state, offer)} ${opened ? "opened" : "replaced the pane"}.`,
      };
    }

    case "decline-offer": {
      const holder = event.paneKey === null ? null : state.panes.find((entry) => entry.key === event.paneKey);
      const offer = holder ? holder.offer : state.cardOffer;
      if (!offer) return state;
      return {
        ...base,
        cardOffer: holder ? state.cardOffer : undefined,
        panes: state.panes.map((entry) => (entry === holder ? { ...entry, offer: undefined } : entry)),
        turns: setMarker(state.turns, offer.turnId, { tone: "ignored", label: "Declined" }),
        announcement: "Suggestion declined. Your work is unchanged.",
      };
    }

    case "answer-close": {
      const turn = state.turns.find((entry) => entry.id === event.turnId);
      const question = turn?.closeQuestion;
      if (!turn || !question || question.answer !== "pending") return state;
      const close = event.answer === "close";
      return {
        ...base,
        panes: close ? state.panes.filter((entry) => entry.key !== question.paneKey) : state.panes,
        turns: setMarker(
          state.turns,
          turn.id,
          close ? { tone: "folded", label: "Closed", paneKey: question.paneKey } : { tone: "asked", label: "Kept", paneKey: question.paneKey },
          { closeQuestion: { ...question, answer: close ? "closed" : "kept" } },
        ),
        announcement: close ? "Closed. Anything you pinned is still in Saved notes." : "Kept open.",
      };
    }

    case "dismiss-pin-prompt":
      return { ...base, panes: state.panes.map((pane) => (pane.key === event.paneKey ? { ...pane, pinPrompt: false } : pane)) };

    case "open-note": {
      if (state.panes.some((pane) => pane.content.kind === "pinned" && pane.content.noteId === event.noteId)) {
        return { ...base, announcement: "That note is already open." };
      }
      const shown = showPinned(state, event.noteId, state.seq);
      const gone = state.panes.filter((pane) => !shown.panes.some((entry) => entry.key === pane.key)).map((pane) => pane.key);
      return {
        ...base,
        panes: shown.panes,
        seq: shown.seq,
        turns: settleQuestions(state.turns, gone),
        announcement: shown.placed === "pane" ? "Your note is open as a Pinned view." : "The bottom pane holds a Widget you changed, so the note is offered there.",
      };
    }

    case "note-line":
      return { ...base, notes: state.notes.map((note) => (note.id === event.noteId ? { ...note, line: event.line.slice(0, NOTE_LINE_LIMIT) } : note)) };

    case "delete-note": {
      const shows = (content: Content) => content.kind === "pinned" && content.noteId === event.noteId;
      const gone = state.panes.filter((pane) => shows(pane.content)).map((pane) => pane.key);
      return {
        ...base,
        notes: state.notes.filter((note) => note.id !== event.noteId),
        panes: state.panes
          .filter((pane) => !shows(pane.content))
          .map((pane) => (pane.offer && shows(pane.offer.content) ? { ...pane, offer: undefined } : pane)),
        turns: settleQuestions(state.turns, gone),
        announcement: "Note deleted.",
      };
    }

    case "reopen":
      return {
        ...base,
        seq: state.seq + 1,
        cardOffer: undefined,
        panes: [{ key: "p" + (state.seq + 1), content: { kind: "live", sel: openingSel(state.lesson), changed: true } }],
        announcement: `${widgetTitle(openingSel(state.lesson))} reopened.`,
      };
  }
}

/** One line per pane, for the on-screen state readout. */
export function describeState(state: State): string[] {
  const slot = (pane: Pane, index: number) => {
    const name = index === 0 ? "top" : "bottom";
    const kind = pane.content.kind === "pinned" ? "Pinned view" : pane.content.changed ? "live, changed" : "live, untouched";
    const extra = [pane.offer ? "offer pending" : "", pane.pinPrompt ? "pin suggested" : ""].filter(Boolean).join(", ");
    return `${name}: ${paneTitle(state, pane)} (${kind}${extra ? "; " + extra : ""})`;
  };
  return [
    ...(state.panes.length ? state.panes.map(slot) : ["no pane open"]),
    `Saved notes: ${state.notes.length}`,
    `closed by learner: ${state.closed.length ? state.closed.map((key) => key.split("|")[0]).join(", ") : "none"}`,
    `announced: ${state.announcement || "—"}`,
  ];
}
