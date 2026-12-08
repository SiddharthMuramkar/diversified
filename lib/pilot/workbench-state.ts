/** The pilot Lesson workspace's Widget pane rules, as one pure state module.
 *
 * - `initialWorkbenchState(lesson)` opens the Widget panes the Lesson data names.
 * - `tutorRequestEvent(lessonId, reply, asked)` validates a Tutor reply's
 *   workspace request into an event.
 * - `applyWorkbenchEvent(state, event)` returns the next state, or the same
 *   state when the event changes nothing.
 * - The `select…` functions are the only way to read a state.
 *
 * The Lesson workspace holds one or two Widget panes, top then bottom. A pane
 * shows a live Prepared or Composed Widget, or a Pinned view. The rules here
 * never silently discard a Widget the learner changed or a Pinned view: such a
 * change arrives as an offer the learner accepts or declines, or a question the
 * learner answers. A change the Tutor makes by itself (replacing an untouched
 * Widget, folding away an untouched pane) can be undone from its message.
 *
 * Pinning saves the view to Saved notes (`selectSavedNotes`), at most
 * `MAX_SAVED_NOTES` per Lesson, one note per view. The Tutor may suggest pinning;
 * only the learner pins, and nothing here sends the notes to the Tutor. From the
 * Saved notes panel the learner opens a note beside the live Widget, edits its
 * line or deletes it.
 *
 * React keeps the side effects: it commits the returned state, writes each
 * `selectEvidence` record to the console, mounts each pane's Widget and reports
 * `rendered` or `renderFailed` for that pane, and reads and writes Saved notes in
 * browser storage (`savedNotesLoaded` brings them in). Resizing is not part of this state.
 *
 * A new rule is one event in the union, one handler and one `case`; a new learner
 * event also gets its entry in `learnerEvents`, which the compiler asks for. */

import type { PilotLessonData } from './lesson-data';
import {
  annotationVisible,
  selectionInputs,
  selectionKey,
  selectionsEqual,
  type AnnotationTarget,
  type WidgetSelection,
} from './widget-selection';
import { buildComposedSaleTimingSpec } from './sale-timing-widget';
import {
  buildComposedStatementSpec,
  composedStatementInputs,
  describeStatementComposition,
  isStatementComposition,
} from './statement-composition';
import { fitNoteLine, MAX_SAVED_NOTES, mergeSavedNotes, noteId, savedNote, type SavedNote } from './saved-notes';
import { pinActionLabel, pinSnapshotsEqual } from './workbench';
import {
  EMPTY_PANE_SUMMARY,
  MAX_CLOSED_IN_SUMMARY,
  panePositions,
  parseWorkspaceRequest,
  type PanePosition,
  type PaneView,
  type PaneSummary,
  type WidgetInputs,
  type WorkspaceAction,
  type WorkspaceRequest,
} from './workspace-request';

export type { PanePosition, PaneSummary, PaneView, SavedNote, WidgetInputs, WorkspaceRequest };

/** A frozen copy of a Widget's view, as a pane shows it. Saved notes keep every one the learner pinned. */
export type PinnedView<T extends WidgetInputs = WidgetInputs> = Readonly<{ inputs: T; selection: WidgetSelection }>;

/** What became of a Tutor request or a learner action, as written to the console. */
export type WorkbenchOutcome =
  | 'displayed' | 'offered' | 'invalid' | 'ignored' | 'render_failed'
  | 'asked' | 'folded'
  | 'accepted' | 'declined'
  | 'interaction' | 'closed' | 'reopened' | 'undone';
/** One console record. Tutor requests carry their action and the pane they reached. */
export type WorkbenchEvidence = {
  readonly turnId: string;
  readonly action?: WorkspaceAction;
  readonly pane?: PanePosition;
  readonly request?: WorkspaceRequest | null;
  readonly outcome: WorkbenchOutcome;
};

/** What the browser keeps of the workbench when a question is sent: how many
 * learner actions had happened and which pane was where. Opaque on purpose. */
declare const markOf: unique symbol;
export type WorkbenchMark = { readonly [markOf]: true };
type Mark = { readonly clock: number; readonly paneIds: readonly number[] };

type TutorTurn = { readonly turnId: string; readonly question: string; readonly askedAt: Mark | null };

/** A selection for the pane the Tutor named by its position when the question was sent. */
type Placement = { readonly pane: PanePosition; readonly selection: WidgetSelection; readonly request: WorkspaceRequest };

/** From the Tutor. */
export type TutorEvent = TutorTurn & (
  | ({ readonly type: 'open' } & Placement)
  | ({ readonly type: 'replace' } & Placement)
  | { readonly type: 'annotate'; readonly pane: PanePosition; readonly target: AnnotationTarget; readonly request: WorkspaceRequest; readonly seenWhenAsked: boolean }
  | { readonly type: 'foldAway'; readonly pane: PanePosition; readonly request: WorkspaceRequest }
  | { readonly type: 'invalid' }
  | { readonly type: 'suggestPin'; readonly pane: PanePosition; readonly request: WorkspaceRequest }
) | {
  /** A completed reply that asked for no change to the panes. */
  readonly type: 'answered';
};

/** A pane as events name it: `selectPanes(state)[n].key`. A key stays with its pane when it moves up. */
export type PaneKey = string;

/** From the learner. "Reset live view" is an `edit` like any other. */
export type LearnerEvent<T extends WidgetInputs = WidgetInputs> =
  | { readonly type: 'edit'; readonly pane: PaneKey; readonly inputs: T }
  | { readonly type: 'close'; readonly pane: PaneKey }
  | { readonly type: 'reopen' }
  | { readonly type: 'pin'; readonly pane: PaneKey }
  | { readonly type: 'acceptOffer' }
  | { readonly type: 'declineOffer' }
  | { readonly type: 'closeIt'; readonly turnId: string }
  | { readonly type: 'keepIt'; readonly turnId: string }
  /** "Not now" on the Tutor's suggestion to pin. */
  | { readonly type: 'dismissPinPrompt' }
  /** "Open beside" in the Saved notes panel: the note as a Pinned view in the bottom pane. */
  | { readonly type: 'openNoteBeside'; readonly note: SavedNote['id'] }
  /** The learner's own line on a note, at most `MAX_NOTE_LINE_LENGTH` characters. */
  | { readonly type: 'editNoteLine'; readonly note: SavedNote['id']; readonly line: string }
  /** "Delete" in the Saved notes panel. */
  | { readonly type: 'deleteNote'; readonly note: SavedNote['id'] }
  /** "Undo" beside the marker of a Tutor message that replaced or folded away a pane by itself. */
  | { readonly type: 'undo'; readonly turnId: string };

/** From rendering, for one pane. */
export type RenderEvent = { readonly type: 'rendered'; readonly pane: PaneKey } | { readonly type: 'renderFailed'; readonly pane: PaneKey };

/** From browser storage: the Lesson's Saved notes, read after the page opened or written
 * by another tab, with `base`, the notes this tab last read from or wrote to storage
 * (absent or null before the first read). */
export type SavedNotesEvent = { readonly type: 'savedNotesLoaded'; readonly notes: readonly SavedNote[]; readonly base?: readonly SavedNote[] | null };

export type WorkbenchEvent<T extends WidgetInputs = WidgetInputs> = TutorEvent | LearnerEvent<T> | RenderEvent | SavedNotesEvent;
type EventOf<Type extends WorkbenchEvent['type']> = Extract<WorkbenchEvent, { readonly type: Type }>;

type Live = {
  readonly view: 'live';
  readonly selection: WidgetSelection;
  readonly inputs: WidgetInputs;
  /** Edited, reset, or closed and reopened by the learner. Pinning is not a change. */
  readonly changed: boolean;
  readonly annotation: AnnotationTarget | null;
};
type Pinned = { readonly view: 'pinned'; readonly pinned: PinnedView };
type Content = Live | Pinned;

type Pane = {
  readonly id: number;
  readonly content: Content;
  /** The learner clock at the learner's last action on this pane. */
  readonly actedAt: number;
  /** The Tutor turn whose request this pane shows; learner actions here are recorded against it. */
  readonly sourceTurnId: string | null;
  /** Raised to mount the pane's Widget afresh. */
  readonly renderRevision: number;
};

/** One offer at a time: a newer offer replaces the one before it. */
type Offer = {
  /** The Tutor turn that made it, or null for the learner's own Pinned view. */
  readonly turnId: string | null;
  /** The pane it would change, or null when accepting opens a new pane. */
  readonly target: number | null;
  readonly content: Content;
  readonly request: WorkspaceRequest | null;
};

/** A Tutor fold-away of the learner's work, waiting for "Close it" or "Keep it" under the Tutor message that asked. */
type CloseQuestion = {
  readonly turnId: string;
  readonly paneId: number;
  readonly request: WorkspaceRequest;
  /** What the pane showed when the Tutor asked. */
  readonly view: Content['view'];
  readonly content: string;
  /** The learner's answer, and where the pane was when they gave it. */
  readonly answer: { readonly kind: 'closed' | 'kept'; readonly at: PanePosition } | null;
};

/** What an automatic Tutor change took off the screen, so the learner can have it back. */
type Undo = (
  /** The Tutor replaced the Widget in `prior`'s pane with `left`. */
  | { readonly kind: 'replace'; readonly prior: Pane; readonly left: Content }
  /** The Tutor folded `prior` away from `index`, leaving the panes `after`. */
  | { readonly kind: 'fold'; readonly prior: Pane; readonly index: number; readonly after: readonly number[] }
) & { readonly done: boolean };

/** What one Tutor message did to the Widget panes, as the small marker on that message says it. */
type Marker = {
  readonly turnId: string;
  readonly kind: PaneMarkerKind;
  /** Where it acted, when two panes were open after it: the top pane is above, the bottom pane below. */
  readonly where: 'above' | 'below' | null;
  /** The pane it acted on, or null when nothing is open there yet. */
  readonly paneId: number | null;
  /** What that pane showed, so the marker leads to it only while it still does. */
  readonly content: string | null;
  /** For an automatic replace or fold-away, what Undo brings back. */
  readonly undo: Undo | null;
};

/** A change shown but not yet confirmed by the pane's renderer, and what to go back to if it fails. */
type Pending = {
  readonly paneId: number;
  /** The pane before the change, or null when the change opened it. */
  readonly prior: Pane | null;
  readonly turnId: string | null;
  readonly request: WorkspaceRequest | null;
  /** The Tutor turn whose change this undoes; if it fails to render, Undo is offered again. */
  readonly undoing?: string;
};

type Data = {
  /** What the Lesson opens with, top first; "Reopen Widget" falls back to the first. */
  readonly opening: readonly WidgetSelection[];
  /** Top first; never more than two. */
  readonly panes: readonly Pane[];
  readonly nextId: number;
  /** Counts learner actions, so a late Tutor reply can tell what happened after its question. */
  readonly clock: number;
  /** Saved notes, newest first, one per view. Closing a pane never removes one. */
  readonly notes: readonly SavedNote[];
  /** The Tutor's suggestion to pin a pane's view, until the learner pins there or says not now. */
  readonly pinPrompt: { readonly paneId: number; readonly turnId: string } | null;
  /** The pane whose pin was refused because Saved notes is full, until the learner's next action. */
  readonly notesFull: number | null;
  /** Live panes the learner closed, most recent last, one per selection. */
  readonly closed: readonly Pane[];
  readonly offer: Offer | null;
  /** One per Tutor turn that asked before closing a pane, oldest first. */
  readonly closeQuestions: readonly CloseQuestion[];
  /** One per Tutor turn that changed a pane or asked about one, oldest first. */
  readonly markers: readonly Marker[];
  readonly pending: readonly Pending[];
  /** What became of the most recent Tutor request. */
  readonly outcome: RequestOutcome;
  /** The question behind the most recent Tutor request, kept so the learner can ask it again. */
  readonly retryQuestion: string | null;
  readonly hasRendered: boolean;
  /** Whether the latest failure happened before any Widget had rendered, and the pane it concerns. */
  readonly failure: { readonly kind: 'first' | 'update'; readonly paneId: number | null } | null;
  /** The latest open, replace or close, for a polite live region. */
  readonly announcement: { readonly text: string; readonly seq: number } | null;
  /** What the event that produced this state recorded. */
  readonly evidence: readonly WorkbenchEvidence[];
};
export type RequestOutcome = 'idle' | 'displayed' | 'offered' | 'invalid' | 'ignored' | 'asked' | 'folded';

declare const inputsOf: unique symbol;
/** Opaque on purpose: React code and tests read it only through the selectors. */
export type WorkbenchState<T extends WidgetInputs = WidgetInputs> = { readonly [inputsOf]: T };

const read = (state: WorkbenchState): Data => state as unknown as Data;
const seal = <T extends WidgetInputs>(data: Data) => data as unknown as WorkbenchState<T>;

const live = (selection: WidgetSelection): Live => ({ view: 'live', selection, inputs: selectionInputs(selection), changed: false, annotation: null });

/** The Lesson names its opening Widget panes; each starts open and untouched. Its
 * Saved notes, newest first, are kept; they open no pane. */
export function initialWorkbenchState<T extends WidgetInputs = WidgetInputs>(lesson: PilotLessonData, notes: readonly SavedNote[] = []): WorkbenchState<T> {
  const panes = lesson.openingPanes.map((selection, index): Pane => ({
    id: index + 1, content: live(selection), actedAt: 0, sourceTurnId: null, renderRevision: 0,
  }));
  return seal<T>({
    opening: lesson.openingPanes,
    panes,
    nextId: panes.length + 1,
    clock: 0,
    notes,
    pinPrompt: null,
    notesFull: null,
    closed: [],
    offer: null,
    closeQuestions: [],
    markers: [],
    pending: [],
    outcome: 'idle',
    retryQuestion: null,
    hasRendered: false,
    failure: null,
    announcement: null,
    evidence: [],
  });
}

/** The parts of a completed Tutor reply, and of the question it answers, that the workbench reads. */
export type TutorReply = { readonly workspaceRequest?: unknown; readonly evidence: { readonly turnId: string } };
export type TutorQuestion = { readonly question: string; readonly paneSummary?: PaneSummary; readonly askedAt?: WorkbenchMark };

/** Every selection a pane shows must compile to a Widget. */
function compiles(selection: WidgetSelection): boolean {
  try {
    if (isStatementComposition(selection)) buildComposedStatementSpec(selection, composedStatementInputs(selection));
    else if (selection.kind === 'composed') buildComposedSaleTimingSpec(selection);
    return true;
  } catch {
    return false;
  }
}

/** Turn a completed Tutor reply into the event to apply: `answered` when it carries no
 * workspace request (nothing else in it is read), else its request, checked against the
 * pane summary that was sent with the question. */
export function tutorRequestEvent(lessonId: string, reply: TutorReply, asked: TutorQuestion): TutorEvent {
  if (reply.workspaceRequest === undefined) return { type: 'answered' };
  const turn: TutorTurn = { turnId: reply.evidence.turnId, question: asked.question, askedAt: asked.askedAt ? asked.askedAt as unknown as Mark : null };
  const summary = asked.paneSummary ?? EMPTY_PANE_SUMMARY;
  const request = parseWorkspaceRequest(lessonId, reply.workspaceRequest, summary);
  if (!request) return { type: 'invalid', ...turn };
  if (request.action === 'annotate') {
    const entry = summary.panes.find((candidate) => candidate.pane === request.pane);
    const seenWhenAsked = !!entry && entry.view === 'live' && entry.selection.kind === 'prepared' && annotationVisible(entry.inputs, request.target);
    return { type: 'annotate', ...turn, pane: request.pane, target: request.target, request, seenWhenAsked };
  }
  if (request.action === 'fold-away') return { type: 'foldAway', ...turn, pane: request.pane, request };
  if (request.action === 'suggest-pin') return { type: 'suggestPin', ...turn, pane: request.pane, request };
  if (!compiles(request.selection)) return { type: 'invalid', ...turn };
  const placement = { ...turn, pane: request.pane, selection: request.selection, request };
  return request.action === 'open' ? { type: 'open', ...placement } : { type: 'replace', ...placement };
}

// ---- Helpers ----

/** Every change goes through here, so each new state carries only its own evidence. */
function advance(state: Data, change: Partial<Omit<Data, 'evidence'>>, ...evidence: WorkbenchEvidence[]): Data {
  return { ...state, ...change, evidence };
}

function announce(state: Data, text: string): Data['announcement'] {
  return { text, seq: (state.announcement?.seq ?? 0) + 1 };
}

const keyOfId = (id: number): PaneKey => `pane-${id}`;
const keyOf = (pane: Pane): PaneKey => keyOfId(pane.id);
const positionAt = (index: number): PanePosition => panePositions[index] ?? 'bottom';
function indexOf(state: Data, id: number | null): number {
  return id === null ? -1 : state.panes.findIndex((pane) => pane.id === id);
}
function byKey(state: Data, key: PaneKey): { pane: Pane; index: number } | null {
  const index = state.panes.findIndex((pane) => keyOf(pane) === key);
  return index < 0 ? null : { pane: state.panes[index], index };
}
function withPane(panes: readonly Pane[], pane: Pane): readonly Pane[] {
  return panes.map((candidate) => (candidate.id === pane.id ? pane : candidate));
}
/** A pane leaves the screen and the bottom pane moves up. An offer, staged render or pin prompt aimed at it goes too. */
function withoutPane(state: Data, pane: Pane): Pick<Data, 'panes' | 'offer' | 'pending' | 'pinPrompt'> {
  return {
    panes: state.panes.filter((candidate) => candidate.id !== pane.id),
    offer: state.offer?.target === pane.id ? null : state.offer,
    pending: state.pending.filter((pending) => pending.paneId !== pane.id),
    pinPrompt: state.pinPrompt?.paneId === pane.id ? null : state.pinPrompt,
  };
}

/** The same Widget view: a live Widget by its selection, a Pinned view by its selection and inputs. */
function sameContent(a: Content, b: Content): boolean {
  if (a.view === 'live') return b.view === 'live' && selectionsEqual(a.selection, b.selection);
  return b.view === 'pinned' && selectionsEqual(a.pinned.selection, b.pinned.selection) && pinSnapshotsEqual(a.pinned.inputs, b.pinned.inputs);
}
function contentKey(content: Content): string {
  return content.view === 'live'
    ? selectionKey(content.selection)
    : `pinned|${selectionKey(content.pinned.selection)}|${JSON.stringify(content.pinned.inputs)}`;
}
const selectionOf = (content: Content): WidgetSelection => (content.view === 'live' ? content.selection : content.pinned.selection);
/** Whether a pane or an offer shows this Saved note as a Pinned view. */
const showsNote = (content: Content, note: SavedNote['id']) =>
  content.view === 'pinned' && noteId(content.pinned.selection, content.pinned.inputs) === note;

/** Whether the learner closed this Widget earlier in the session. */
function closedByLearner(state: Data, selection: WidgetSelection): boolean {
  return state.closed.some((pane) => selectionsEqual(selectionOf(pane.content), selection));
}
const withoutClosed = (state: Data, selection: WidgetSelection) =>
  state.closed.filter((pane) => !selectionsEqual(selectionOf(pane.content), selection));
/** The learner closes a pane: a live Widget is remembered as they left it, and counts as changed. */
function learnerClose(state: Data, pane: Pane): Pick<Data, 'panes' | 'offer' | 'pending' | 'pinPrompt' | 'closed'> {
  const closed = pane.content.view === 'live'
    ? [...withoutClosed(state, pane.content.selection), { ...pane, content: { ...pane.content, changed: true, annotation: null }, actedAt: state.clock + 1 }]
    : state.closed;
  return { ...withoutPane(state, pane), closed };
}

/** The pane a Tutor request names: the one that held that position when the question was sent. */
function namedPane(state: Data, position: PanePosition, askedAt: Mark | null): Pane | undefined {
  const index = panePositions.indexOf(position);
  const id = askedAt?.paneIds[index];
  return id === undefined ? state.panes[index] : state.panes.find((pane) => pane.id === id);
}
/** A learner action on the pane after the question was sent; without a mark, assume one. */
const actedSince = (pane: Pane, askedAt: Mark | null) => askedAt === null || pane.actedAt > askedAt.clock;

type Staging = {
  readonly turnId: string | null;
  readonly request: WorkspaceRequest | null;
  /** A closed pane coming back, kept with its identity, instead of a new pane. */
  readonly reopening?: Pane;
  /** The Tutor turn whose change this undoes. */
  readonly undoing?: string;
};

/** Show `content` in a pane and wait for its renderer to confirm it. `index` past
 * the last pane opens a pane there. Until a Widget has rendered, each change mounts afresh. */
function stage(state: Data, index: number, content: Content, staging: Staging, change: Partial<Omit<Data, 'panes' | 'pending' | 'nextId'>>, ...evidence: WorkbenchEvidence[]): Data {
  const prior = state.panes[index] ?? null;
  const opened: Pane = staging.reopening ?? { id: state.nextId, content, actedAt: state.clock, sourceTurnId: null, renderRevision: 0 };
  const pane: Pane = prior
    ? { ...prior, content, renderRevision: state.hasRendered ? prior.renderRevision : prior.renderRevision + 1 }
    : { ...opened, content };
  const earlier = state.pending.find((pending) => pending.paneId === pane.id);
  const pending: Pending = {
    paneId: pane.id, prior: earlier ? earlier.prior : prior, turnId: staging.turnId, request: staging.request,
    ...(staging.undoing && { undoing: staging.undoing }),
  };
  const sameWidget = prior?.content.view === 'live' && content.view === 'live' && selectionsEqual(prior.content.selection, content.selection);
  return advance(state, {
    panes: prior ? withPane(state.panes, pane) : [...state.panes, pane],
    nextId: prior || staging.reopening ? state.nextId : state.nextId + 1,
    pending: [...state.pending.filter((candidate) => candidate.paneId !== pane.id), pending],
    pinPrompt: state.pinPrompt?.paneId === pane.id && !sameWidget ? null : state.pinPrompt,
    ...change,
  }, ...evidence);
}

function failureKind(state: Data): 'first' | 'update' {
  return state.hasRendered ? 'update' : 'first';
}

/** Every Tutor request, valid or not, leaves its question behind for a retry. */
function withRetryQuestion(state: Data, turn: TutorTurn): Data {
  return { ...state, retryQuestion: turn.question };
}

/** A shown Tutor change withdraws the Tutor's earlier offer; the learner's own Pinned view offer stays. */
const keepLearnerOffer = (offer: Offer | null) => (offer?.turnId === null ? offer : null);

const describe = (selection: WidgetSelection) =>
  isStatementComposition(selection) ? `a Composed Widget of ${describeStatementComposition(selection)}`
  : `${selection.kind === 'composed' ? 'a Composed Widget of ' : ''}${selection.preset.replaceAll('-', ' ')}`;

/** How a marker names the pane at `index`: above or below when two panes are open, nothing for the only pane. */
const whereAt = (state: Data, index: number): Marker['where'] =>
  state.panes.length < panePositions.length ? null : index === 0 ? 'above' : 'below';

/** Record what a Tutor message did to `pane` (or to no pane yet), and for an automatic
 * change what Undo brings back; a turn has one marker. */
function marked(state: Data, turnId: string, kind: PaneMarkerKind, where: Marker['where'], pane: Pane | undefined, undo: Undo | null = null): Data {
  const marker: Marker = { turnId, kind, where, paneId: pane?.id ?? null, content: pane ? contentKey(pane.content) : null, undo };
  return { ...state, markers: [...state.markers.filter((candidate) => candidate.turnId !== turnId), marker] };
}

// ---- From the Tutor ----

/** A request the panes cannot show changes nothing but the message. */
function invalid(state: Data, event: EventOf<'invalid'>): Data {
  return advance(withRetryQuestion(state, event), { outcome: 'invalid', failure: { kind: failureKind(state), paneId: null } },
    { turnId: event.turnId, request: null, outcome: 'invalid' });
}

/** A completed reply that asks for no change ends the turn: a notice that an earlier
 * suggestion could not be loaded no longer applies. A first Widget that never rendered
 * is not fixed by an answer, so that notice stays. Nothing else changes. */
function answered(state: Data): Data {
  if (state.outcome !== 'invalid' || !state.hasRendered) return state;
  return advance(state, { outcome: 'idle', failure: null });
}

function offer(state: Data, event: EventOf<'open' | 'replace'>, target: number | null, at: PanePosition): Data {
  const index = indexOf(state, target);
  const where = index >= 0 ? whereAt(state, index) : state.panes.length > 0 ? 'below' : null;
  return marked(advance(withRetryQuestion(state, event), {
    outcome: 'offered',
    offer: { turnId: event.turnId, target, content: live(event.selection), request: event.request },
  }, { turnId: event.turnId, action: event.request.action, pane: at, request: event.request, outcome: 'offered' }), event.turnId, 'offered', where, state.panes[index]);
}

/** A Tutor request that changes nothing on screen, recorded at once against `pane`. */
function ignored(state: Data, event: TutorTurn & { readonly request: WorkspaceRequest }, pane: PanePosition): Data {
  return advance(withRetryQuestion(state, event), { outcome: 'ignored' },
    { turnId: event.turnId, action: event.request.action, pane, request: event.request, outcome: 'ignored' });
}

/** A request for the view a pane already shows does nothing and resets nothing; only a
 * Widget that has not yet rendered at all is mounted afresh by it. */
function alreadyShowing(state: Data, event: EventOf<'open' | 'replace'>, index: number): Data {
  const pane = state.panes[index];
  return state.hasRendered ? ignored(state, event, positionAt(index)) : show(state, event, index, pane.content, null);
}

/** The Tutor's change goes on screen now; it is recorded as displayed once the pane renders. */
function show(state: Data, event: EventOf<'open' | 'replace'>, index: number, content: Content, text: string | null): Data {
  return stage(withRetryQuestion(state, event), index, content, event, {
    outcome: 'displayed',
    offer: keepLearnerOffer(state.offer),
    announcement: text ? announce(state, text) : state.announcement,
  });
}

/** `open` is judged against the panes the learner had when they asked. With two
 * panes then, it is a `replace` of the pane it names. With one or none, it adds a pane
 * below them, unless the learner has since closed one of those panes or filled the
 * place it would take: then it arrives as an offer, so a late reply never fills in
 * again what the learner just closed. A Widget the learner closed comes back only as
 * an offer. Working in a pane that stays open does not hold the new pane back. */
function open(state: Data, event: EventOf<'open'>): Data {
  const askedWith = event.askedAt?.paneIds ?? state.panes.map((pane) => pane.id);
  if (askedWith.length === panePositions.length) return replace(state, event);
  if (askedWith.some((id) => indexOf(state, id) < 0)) return offer(state, event, null, positionAt(state.panes.length));
  if (state.panes.length === panePositions.length) {
    const below = state.panes[panePositions.length - 1];
    return offer(state, event, below.id, positionAt(panePositions.length - 1));
  }
  const index = state.panes.length;
  const top = state.panes[0];
  if (top?.content.view === 'live' && selectionsEqual(top.content.selection, event.selection)) return alreadyShowing(state, event, 0);
  if (closedByLearner(state, event.selection)) return offer(state, event, null, positionAt(index));
  const shown = show(state, event, index, live(event.selection), index === 0 ? 'The Tutor opened a Widget pane.' : 'The Tutor opened a Widget pane below.');
  return marked(shown, event.turnId, 'opened', index === 0 ? null : 'below', shown.panes[index]);
}

/** An untouched live Widget is replaced. A changed Widget, a Pinned view, a pane the
 * learner acted on after the question, or a Widget the learner closed gets an offer.
 * The view already showing is left alone. A pane that has gone is treated as `open`, as an offer. */
function replace(state: Data, event: EventOf<'open' | 'replace'>): Data {
  const pane = namedPane(state, event.pane, event.askedAt);
  if (!pane) {
    const atNamed = state.panes.length === panePositions.length ? state.panes[panePositions.indexOf(event.pane)] : undefined;
    return atNamed ? offer(state, event, atNamed.id, event.pane) : offer(state, event, null, positionAt(state.panes.length));
  }
  const index = indexOf(state, pane.id);
  const { content } = pane;
  if (content.view === 'live' && selectionsEqual(content.selection, event.selection)) return alreadyShowing(state, event, index);
  if (content.view === 'pinned' || content.changed || actedSince(pane, event.askedAt) || closedByLearner(state, event.selection)) {
    return offer(state, event, pane.id, positionAt(index));
  }
  const left = live(event.selection);
  const shown = show(state, event, index, left, `The Tutor replaced the ${positionAt(index)} Widget pane.`);
  return marked(shown, event.turnId, 'replaced', whereAt(shown, index), shown.panes[index], { kind: 'replace', prior: pane, left, done: false });
}

/** An annotation needs its figure on screen in a live Prepared Widget both when the learner asked and now. */
function annotate(state: Data, event: EventOf<'annotate'>): Data {
  const { turnId, target } = event;
  const pane = namedPane(state, event.pane, event.askedAt);
  const index = pane ? indexOf(state, pane.id) : -1;
  const content = pane?.content;
  if (!pane || !event.seenWhenAsked || content?.view !== 'live' || content.selection.kind !== 'prepared' || !annotationVisible(content.inputs, target)) return ignored(state, event, event.pane);
  const shown = stage(withRetryQuestion(state, event), index, { ...content, annotation: target }, event, { outcome: 'displayed' });
  return marked(shown, turnId, 'annotated', null, shown.panes[index]);
}

/** An untouched live Widget folds away and the other pane takes the column. A changed
 * Widget, a Pinned view or a pane the learner acted on after the question is never
 * closed silently: the learner is asked under the Tutor's message. A pane that has
 * gone, or the only pane left, is not folded away. */
function foldAway(state: Data, event: EventOf<'foldAway'>): Data {
  const { turnId, request } = event;
  const pane = namedPane(state, event.pane, event.askedAt);
  const index = pane ? indexOf(state, pane.id) : -1;
  if (!pane || state.panes.length < 2) return ignored(state, event, event.pane);
  const { content } = pane;
  if (content.view === 'pinned' || content.changed || actedSince(pane, event.askedAt)) {
    const at = positionAt(index);
    return marked(advance(withRetryQuestion(state, event), {
      outcome: 'asked',
      closeQuestions: [...state.closeQuestions, { turnId, paneId: pane.id, request, view: content.view, content: contentKey(content), answer: null }],
      announcement: announce(state, `The Tutor asks whether to close the ${at} Widget pane. Answer under its reply.`),
    }, { turnId, action: 'fold-away', pane: at, request, outcome: 'asked' }), turnId, 'asked', null, pane);
  }
  const text = paneLeftText(state, index, (which) => `The Tutor folded away the ${which} Widget pane.`);
  const remaining = withoutPane(state, pane);
  const undo: Undo = { kind: 'fold', prior: pane, index, after: remaining.panes.map((left) => left.id), done: false };
  return marked(advance(withRetryQuestion(state, event), {
    ...remaining,
    outcome: 'folded',
    announcement: announce(state, text),
  }, { turnId, action: 'fold-away', pane: positionAt(index), request, outcome: 'folded' }), turnId, 'folded', null, pane, undo);
}

/** The Tutor may suggest pinning a pane's live Widget; only the learner pins. A
 * pane that has gone, a Pinned view, a view already saved or a full Saved notes is ignored. */
function suggestPin(state: Data, event: EventOf<'suggestPin'>): Data {
  const { turnId, request } = event;
  const pane = namedPane(state, event.pane, event.askedAt);
  if (!pane || pane.content.view !== 'live' || isSaved(state, pane.content) || state.notes.length >= MAX_SAVED_NOTES) return ignored(state, event, event.pane);
  const position = positionAt(indexOf(state, pane.id));
  return marked(advance(withRetryQuestion(state, event), {
    outcome: 'displayed',
    pinPrompt: { paneId: pane.id, turnId },
    announcement: announce(state, `The Tutor suggests pinning the ${position} Widget pane.`),
  }, { turnId, action: 'suggest-pin', pane: position, request, outcome: 'displayed' }), turnId, 'suggested', null, pane);
}

// ---- From the learner ----

/** A learner action on a pane, recorded only once a Tutor turn has put that pane's Widget on screen. */
function learnerAction(state: Data, pane: Pane, index: number, outcome: WorkbenchOutcome, change: Partial<Data>): Data {
  return advance(state, { clock: state.clock + 1, ...change },
    ...(pane.sourceTurnId ? [{ turnId: pane.sourceTurnId, pane: positionAt(index), outcome }] : []));
}

function edit(state: Data, event: EventOf<'edit'>): Data {
  const found = byKey(state, event.pane);
  if (!found || found.pane.content.view !== 'live') return state;
  const { pane, index } = found;
  const content = pane.content as Live;
  const annotation = content.annotation && annotationVisible(event.inputs, content.annotation) ? content.annotation : null;
  const next: Pane = { ...pane, content: { ...content, inputs: event.inputs, changed: true, annotation }, actedAt: state.clock + 1 };
  return learnerAction(state, pane, index, 'interaction', { panes: withPane(state.panes, next) });
}

/** Closing a pane moves the bottom pane up. A closed live Widget counts as changed and
 * is remembered; a closed Pinned view stays in Saved notes. */
function close(state: Data, event: EventOf<'close'>): Data {
  const found = byKey(state, event.pane);
  if (!found) return state;
  const { pane, index } = found;
  return learnerAction(state, pane, index, 'closed', { ...learnerClose(state, pane), announcement: announce(state, closedText(state, index)) });
}

/** What the live region says when the learner closes the pane at `index`. */
function closedText(state: Data, index: number): string {
  return paneLeftText(state, index, (which) => (which === 'only' ? 'Widget pane closed.' : `${which === 'top' ? 'Top' : 'Bottom'} Widget pane closed.`));
}

/** What the live region says when the pane at `index` leaves: `say` names it as the only,
 * the top or the bottom pane, and when the top pane leaves another, the bottom pane moved up. */
function paneLeftText(state: Data, index: number, say: (which: 'only' | PanePosition) => string): string {
  if (state.panes.length === 1) return say('only');
  return index === 0 ? `${say('top')} The bottom pane moved up.` : say('bottom');
}

/** The unanswered question under the Tutor message of `turnId`, while its pane still shows
 * what the Tutor saw and the Tutor has not asked about that pane again since. */
function openQuestion(state: Data, turnId: string | undefined): { question: CloseQuestion; pane: Pane; index: number } | null {
  const question = state.closeQuestions.findLast((candidate) => candidate.turnId === turnId);
  if (!question || question.answer) return null;
  if (state.closeQuestions.findLast((candidate) => candidate.paneId === question.paneId) !== question) return null;
  const index = indexOf(state, question.paneId);
  const pane = state.panes[index];
  return pane && contentKey(pane.content) === question.content ? { question, pane, index } : null;
}
const recordAnswer = (state: Data, question: CloseQuestion, answer: CloseQuestion['answer']) =>
  state.closeQuestions.map((candidate) => (candidate === question ? { ...candidate, answer } : candidate));

/** "Close it": the learner closes the pane the Tutor asked about, as with their own close. */
function closeIt(state: Data, event: EventOf<'closeIt'>): Data {
  const asked = openQuestion(state, event.turnId);
  if (!asked) return state;
  const { question: { turnId, request }, pane, index } = asked;
  const at = positionAt(index);
  return advance(state, {
    clock: state.clock + 1,
    ...learnerClose(state, pane),
    closeQuestions: recordAnswer(state, asked.question, { kind: 'closed', at }),
    announcement: announce(state, closedText(state, index)),
  }, { turnId, pane: at, outcome: 'accepted' }, { turnId, action: 'fold-away', pane: at, request, outcome: 'folded' });
}

/** "Keep it": nothing changes on screen. It is a learner action on that pane, so a late fold-away of it asks again. */
function keepIt(state: Data, event: EventOf<'keepIt'>): Data {
  const asked = openQuestion(state, event.turnId);
  if (!asked) return state;
  const { question: { turnId }, pane, index } = asked;
  const at = positionAt(index);
  return advance(state, {
    clock: state.clock + 1,
    panes: withPane(state.panes, { ...pane, actedAt: state.clock + 1 }),
    closeQuestions: recordAnswer(state, asked.question, { kind: 'kept', at }),
    announcement: announce(state, `You kept the ${at} Widget pane.`),
  }, { turnId, pane: at, outcome: 'declined' });
}

/** The change a marker's Undo would take back, while it can: only the latest automatic
 * Tutor change to that pane, not undone yet, and only while the workspace still shows
 * what the Tutor left there (the Widget it put in the pane; the panes it left after a fold). */
function undoable(state: Data, marker: Marker): Undo | null {
  const { undo } = marker;
  if (!undo || undo.done) return null;
  const later = state.markers.slice(state.markers.indexOf(marker) + 1);
  if (later.some((candidate) => candidate.undo?.prior.id === undo.prior.id)) return null;
  if (undo.kind === 'replace') return state.panes.find((pane) => pane.id === undo.prior.id)?.content === undo.left ? undo : null;
  const ids = state.panes.map((pane) => pane.id);
  return ids.length === undo.after.length && ids.every((id, index) => id === undo.after[index]) ? undo : null;
}

/** "Undo": the pane the Tutor replaced or folded away comes back as the learner had it,
 * in its place. It is the learner's action on that pane, recorded under the Tutor's turn. */
function undo(state: Data, event: EventOf<'undo'>): Data {
  const marker = state.markers.find((candidate) => candidate.turnId === event.turnId);
  const change = marker && undoable(state, marker);
  if (!marker || !change) return state;
  const clock = state.clock + 1;
  const markers = state.markers.map((candidate) => (candidate === marker ? { ...candidate, undo: { ...change, done: true } } : candidate));
  const staging = { turnId: null, request: null, undoing: event.turnId };
  if (change.kind === 'replace') {
    const index = indexOf(state, change.prior.id);
    const at = positionAt(index);
    const restoring: Data = { ...state, clock, markers, panes: withPane(state.panes, { ...state.panes[index], actedAt: clock, sourceTurnId: change.prior.sourceTurnId }) };
    return stage(restoring, index, change.prior.content, staging,
      { announcement: announce(state, `Undone. The ${at} Widget pane shows your Widget again.`) },
      { turnId: event.turnId, pane: at, outcome: 'undone' });
  }
  const index = Math.min(change.index, state.panes.length);
  const at = positionAt(index);
  const restored: Pane = { ...change.prior, actedAt: clock };
  const text = index === 0 && state.panes.length > 0
    ? `Undone. The ${at} Widget pane is back. The other pane moved down.`
    : `Undone. The ${at} Widget pane is back.`;
  return advance(state, {
    clock,
    markers,
    panes: state.panes.toSpliced(index, 0, restored),
    pending: [...state.pending, { paneId: restored.id, prior: null, ...staging }],
    announcement: announce(state, text),
  }, { turnId: event.turnId, pane: at, outcome: 'undone' });
}

/** With every pane closed, the learner can bring back the last Widget they closed, as they
 * left it. When there is none (the Tutor folded their Widget away and they closed what was
 * left), "Reopen Widget" opens the Lesson's opening pane, so it always reopens something. */
function reopen(state: Data): Data {
  if (state.panes.length > 0) return state;
  const pane = state.closed.at(-1);
  if (!pane) {
    const [first] = state.opening;
    if (!first) return state;
    const clock = state.clock + 1;
    return stage({ ...state, clock }, 0, live(first), { turnId: null, request: null }, { announcement: announce(state, 'Widget pane reopened.') });
  }
  const reopened: Pane = { ...pane, actedAt: state.clock + 1 };
  return learnerAction(state, pane, 0, 'reopened', {
    panes: [reopened],
    closed: state.closed.slice(0, -1),
    announcement: announce(state, 'Widget pane reopened.'),
  });
}

const isSaved = (state: Data, content: Live) => {
  const id = noteId(content.selection, content.inputs);
  return state.notes.some((note) => note.id === id);
};

/** Pinning saves the view to Saved notes and is not a change to the Widget. From
 * the top pane the Pinned view shows in the bottom pane: it replaces an untouched
 * live Widget or a Pinned view there, and is offered over a changed Widget. Pinning
 * the bottom pane's Widget only saves it. A view already saved keeps its one note.
 * With Saved notes full, a new view saves nothing and shows nothing; the learner
 * is asked to delete a note first. Pinning where the Tutor suggested it answers the suggestion. */
function pin(state: Data, event: EventOf<'pin'>): Data {
  const found = byKey(state, event.pane);
  if (!found || found.pane.content.view !== 'live') return state;
  const { pane, index } = found;
  const { inputs, selection } = found.pane.content;
  const id = noteId(selection, inputs);
  const known = state.notes.find((note) => note.id === id);
  const acted: Data = { ...state, clock: state.clock + 1, panes: withPane(state.panes, { ...pane, actedAt: state.clock + 1 }) };
  if (!known && state.notes.length >= MAX_SAVED_NOTES) {
    return advance(acted, { notesFull: pane.id, announcement: announce(state, 'Saved notes is full. Nothing was pinned.') });
  }
  const note = known ?? savedNote(selection, inputs);
  const content: Pinned = { view: 'pinned', pinned: { inputs: note.inputs, selection: note.selection } };
  const prompt = state.pinPrompt?.paneId === pane.id ? state.pinPrompt : null;
  const answered = prompt ? [{ turnId: prompt.turnId, pane: positionAt(index), outcome: 'accepted' as const }] : [];
  const bottom = state.panes[1];
  if (index === 0 && bottom && sameContent(bottom.content, content)) return prompt ? advance(state, { pinPrompt: null }, ...answered) : state;
  const kept: Data = { ...acted, notes: known ? state.notes : [note, ...state.notes], pinPrompt: prompt ? null : state.pinPrompt };
  if (index !== 0) return advance(kept, {}, ...answered);
  return showBeside(kept, content, ...answered);
}

/** The pin rules for showing a Pinned view beside the live Widget: in the bottom pane
 * (the top pane when none is open), replacing a Pinned view or an untouched live
 * Widget there, and offered over a Widget the learner changed. It is a learner action on that pane. */
function showBeside(state: Data, content: Pinned, ...evidence: WorkbenchEvidence[]): Data {
  const index = Math.min(state.panes.length, panePositions.length - 1);
  const target = state.panes[index];
  const acted = target ? { ...state, panes: withPane(state.panes, { ...target, actedAt: state.clock }) } : state;
  if (target?.content.view === 'live' && target.content.changed) {
    return advance(acted, { offer: { turnId: null, target: target.id, content, request: null } }, ...evidence);
  }
  return stage(acted, index, content, { turnId: null, request: null }, { announcement: announce(state, `Pinned view shown in the ${positionAt(index)} Widget pane.`) }, ...evidence);
}

/** "Open beside": a note from Saved notes follows the pin rules. A note already on screen stays where it is. */
function openNoteBeside(state: Data, event: EventOf<'openNoteBeside'>): Data {
  const note = state.notes.find((candidate) => candidate.id === event.note);
  if (!note) return state;
  const content: Pinned = { view: 'pinned', pinned: { inputs: note.inputs, selection: note.selection } };
  if (state.panes.some((pane) => sameContent(pane.content, content))) return state;
  return showBeside({ ...state, clock: state.clock + 1 }, content);
}

/** "Not now": the suggestion goes and nothing is pinned. */
function dismissPinPrompt(state: Data): Data {
  const { pinPrompt: prompt } = state;
  if (!prompt) return state;
  const position = positionAt(Math.max(0, indexOf(state, prompt.paneId)));
  return advance(state, { clock: state.clock + 1, pinPrompt: null }, { turnId: prompt.turnId, pane: position, outcome: 'declined' });
}

/** Accepting shows the offer in the pane it names, or opens a pane below the open ones
 * (the bottom pane when two are open). A suggestion for the Widget already in the pane
 * keeps the learner's inputs; one for a Widget the learner closed brings it back as they left it. */
function acceptOffer(state: Data): Data {
  const { offer: accepted } = state;
  if (!accepted) return state;
  const clock = state.clock + 1;
  const selection = selectionOf(accepted.content);
  const targetIndex = indexOf(state, accepted.target);
  const index = targetIndex >= 0 ? targetIndex : Math.min(state.panes.length, panePositions.length - 1);
  const current = state.panes[index];
  const reclosed = accepted.content.view === 'live' && !current
    ? state.closed.findLast((pane) => selectionsEqual(selectionOf(pane.content), selection))
    : undefined;
  const content: Content = reclosed ? reclosed.content
    : accepted.content.view === 'live' && current?.content.view === 'live' && selectionsEqual(current.content.selection, selection)
      ? { ...current.content, annotation: null }
      : accepted.content;
  const position = positionAt(index);
  const text = accepted.content.view === 'pinned'
    ? 'Pinned view shown in the bottom Widget pane.'
    : `The suggested Widget is now in the ${position} Widget pane.`;
  const base: Data = {
    ...state,
    clock,
    closed: withoutClosed(state, selection),
    panes: current ? withPane(state.panes, { ...current, actedAt: clock }) : state.panes,
  };
  const shown = stage(base, index, content,
    { turnId: accepted.turnId, request: accepted.request, reopening: reclosed && { ...reclosed, actedAt: clock } },
    { offer: null, outcome: accepted.turnId ? 'displayed' : state.outcome, announcement: announce(state, text) },
    ...(accepted.turnId ? [{ turnId: accepted.turnId, pane: position, outcome: 'accepted' as const }] : []));
  const offered = accepted.turnId === null ? undefined : state.markers.find((marker) => marker.turnId === accepted.turnId);
  // The offer's message now leads to the pane that shows what it offered.
  return offered ? marked(shown, offered.turnId, offered.kind, offered.where, shown.panes[index]) : shown;
}

function declineOffer(state: Data): Data {
  const { offer: declined } = state;
  if (!declined) return state;
  const position = positionAt(Math.max(0, indexOf(state, declined.target)));
  return advance(state, {
    clock: state.clock + 1,
    offer: null,
    outcome: state.outcome === 'offered' ? 'idle' : state.outcome,
  }, ...(declined.turnId ? [{ turnId: declined.turnId, pane: position, outcome: 'declined' as const }] : []));
}

/** The learner's line on a note; the note keeps its place. Nothing on screen changes. */
function editNoteLine(state: Data, event: EventOf<'editNoteLine'>): Data {
  const line = fitNoteLine(event.line);
  const index = state.notes.findIndex((note) => note.id === event.note);
  const note = state.notes[index];
  if (!note || note.line === line) return state;
  return advance(state, { notes: state.notes.with(index, savedNote(note.selection, note.inputs, line)) });
}

/** "Delete": the note leaves Saved notes. A pane showing it closes, as if the learner
 * closed it, and an offer of it is withdrawn, so nothing on screen shows a note that is gone. */
function deleteNote(state: Data, event: EventOf<'deleteNote'>): Data {
  const notes = state.notes.filter((note) => note.id !== event.note);
  if (notes.length === state.notes.length) return state;
  const rest: Data = { ...state, offer: state.offer && showsNote(state.offer.content, event.note) ? null : state.offer };
  const index = state.panes.findIndex((pane) => showsNote(pane.content, event.note));
  if (index < 0) return advance(rest, { notes, announcement: announce(state, 'Note deleted from Saved notes.') });
  const text = paneLeftText(state, index, (which) => `Note deleted. The ${which === 'only' ? '' : `${which} `}Widget pane that showed it closed.`);
  const pane = state.panes[index];
  return learnerAction(rest, pane, index, 'closed', { ...learnerClose(rest, pane), notes, announcement: announce(state, text) });
}

// ---- From rendering ----

/** Confirms a staged change in that pane. With nothing staged and nothing to retry,
 * a successful render clears an old failure. */
function rendered(state: Data, event: EventOf<'rendered'>): Data {
  const found = byKey(state, event.pane);
  if (!found) return state;
  const { pane, index } = found;
  const pending = state.pending.find((candidate) => candidate.paneId === pane.id);
  if (pending) {
    const shownTurn = pending.turnId && pending.request?.action !== 'annotate' ? pending.turnId : pane.sourceTurnId;
    return advance(state, {
      hasRendered: true,
      pending: state.pending.filter((candidate) => candidate !== pending),
      panes: withPane(state.panes, { ...pane, sourceTurnId: shownTurn }),
    }, ...(pending.turnId && pending.request
      ? [{ turnId: pending.turnId, action: pending.request.action, pane: positionAt(index), request: pending.request, outcome: 'displayed' as const }]
      : []));
  }
  const staleFailure = state.outcome === 'invalid' && !state.retryQuestion;
  if (state.hasRendered && !staleFailure) return state;
  return advance(state, { hasRendered: true, outcome: staleFailure ? 'idle' : state.outcome });
}

/** A failed render never costs the learner their view: only that pane goes back to what it showed before. */
function renderFailed(state: Data, event: EventOf<'renderFailed'>): Data {
  const found = byKey(state, event.pane);
  if (!found) return state;
  const { pane, index } = found;
  const kind = failureKind(state);
  const pending = state.pending.find((candidate) => candidate.paneId === pane.id);
  if (!pending) return advance(state, { outcome: 'invalid', failure: { kind, paneId: pane.id } });
  const panes = pending.prior
    ? withPane(state.panes, { ...pending.prior, renderRevision: Math.max(pane.renderRevision, pending.prior.renderRevision) + 1 })
    : state.panes.filter((candidate) => candidate.id !== pane.id);
  const { offer: waiting } = state;
  return advance(state, {
    panes,
    pending: state.pending.filter((candidate) => candidate !== pending),
    // Only an offer aimed at this pane, or made by the turn that failed, goes with it.
    offer: waiting && (waiting.target === pane.id || (pending.turnId !== null && waiting.turnId === pending.turnId)) ? null : waiting,
    // A Tutor change that never showed leaves its message without a marker; an accepted offer stays
    // offered; an Undo whose Widget never showed can be used again.
    markers: state.markers
      .filter((marker) => marker.turnId !== pending.turnId || marker.kind === 'offered')
      .map((marker) => (marker.turnId === pending.undoing && marker.undo ? { ...marker, undo: { ...marker.undo, done: false } } : marker)),
    outcome: 'invalid',
    failure: { kind, paneId: pending.prior ? pane.id : null },
  }, ...(pending.turnId && pending.request
    ? [{ turnId: pending.turnId, action: pending.request.action, pane: positionAt(index), request: pending.request, outcome: 'render_failed' as const }]
    : []));
}

// ---- From browser storage ----

/** The stored notes merged with this tab's (`mergeSavedNotes`): a note pinned here that
 * storage does not hold yet is kept ahead of them, and a note deleted in either tab stays
 * deleted. Panes are left alone, even one showing a note another tab deleted. */
function savedNotesLoaded(state: Data, event: EventOf<'savedNotesLoaded'>): Data {
  return advance(state, { notes: mergeSavedNotes(state.notes, event.notes, event.base ?? null) });
}

// ---- Interface ----

/** Every learner event, so the compiler asks for each new one here. */
const learnerEvents: Record<LearnerEvent['type'], true> = {
  edit: true, close: true, reopen: true, pin: true, acceptOffer: true, declineOffer: true, closeIt: true, keepIt: true,
  dismissPinPrompt: true, openNoteBeside: true, editNoteLine: true, deleteNote: true, undo: true,
};
const isLearnerEvent = (event: WorkbenchEvent): event is LearnerEvent => Object.hasOwn(learnerEvents, event.type);

/** The learner's next action clears the "Saved notes is full" message; an event that changes nothing keeps it. */
function transition(state: Data, event: WorkbenchEvent): Data {
  if (state.notesFull === null || !isLearnerEvent(event)) return handle(state, event);
  const cleared: Data = { ...state, notesFull: null };
  const next = handle(cleared, event);
  return next === cleared ? state : next;
}

function handle(state: Data, event: WorkbenchEvent): Data {
  switch (event.type) {
    case 'open': return open(state, event);
    case 'replace': return replace(state, event);
    case 'annotate': return annotate(state, event);
    case 'foldAway': return foldAway(state, event);
    case 'invalid': return invalid(state, event);
    case 'suggestPin': return suggestPin(state, event);
    case 'answered': return answered(state);
    case 'edit': return edit(state, event);
    case 'close': return close(state, event);
    case 'reopen': return reopen(state);
    case 'pin': return pin(state, event);
    case 'acceptOffer': return acceptOffer(state);
    case 'declineOffer': return declineOffer(state);
    case 'closeIt': return closeIt(state, event);
    case 'keepIt': return keepIt(state, event);
    case 'dismissPinPrompt': return dismissPinPrompt(state);
    case 'openNoteBeside': return openNoteBeside(state, event);
    case 'editNoteLine': return editNoteLine(state, event);
    case 'deleteNote': return deleteNote(state, event);
    case 'undo': return undo(state, event);
    case 'rendered': return rendered(state, event);
    case 'renderFailed': return renderFailed(state, event);
    case 'savedNotesLoaded': return savedNotesLoaded(state, event);
  }
}

export function applyWorkbenchEvent<T extends WidgetInputs>(state: WorkbenchState<T>, event: WorkbenchEvent<T>): WorkbenchState<T> {
  return seal<T>(transition(read(state), event));
}

/** What one Widget pane renders. A new `renderKey` means its Widget must be mounted afresh. */
export type WidgetPaneView<T extends WidgetInputs = WidgetInputs> = {
  readonly key: PaneKey;
  readonly position: PanePosition;
  readonly view: PaneView;
  readonly selection: WidgetSelection;
  readonly inputs: T;
  /** What "Reset live view" restores: the inputs this pane's Widget opened with. */
  readonly resetInputs: T;
  readonly changed: boolean;
  readonly annotation: AnnotationTarget | null;
  readonly renderKey: string;
  /** For a live top pane, replacing the Pinned view shown below is labelled as such. */
  readonly pinActionLabel: ReturnType<typeof pinActionLabel>;
};

/** The open Widget panes, top first; empty when the learner closed them all. */
export function selectPanes<T extends WidgetInputs>(state: WorkbenchState<T>): readonly WidgetPaneView<T>[] {
  const { panes } = read(state);
  const below = panes[1]?.content;
  return panes.map((pane, index) => {
    const { content } = pane;
    const isLive = content.view === 'live';
    const shownBelow = index === 0 && isLive && below?.view === 'pinned';
    const current = shownBelow && sameContent(below, { view: 'pinned', pinned: { inputs: content.inputs, selection: content.selection } });
    return {
      key: keyOf(pane),
      position: positionAt(index),
      view: content.view,
      selection: selectionOf(content),
      inputs: (isLive ? content.inputs : content.pinned.inputs) as T,
      resetInputs: selectionInputs(selectionOf(content)) as T,
      changed: isLive ? content.changed : false,
      annotation: isLive ? content.annotation : null,
      renderKey: `${keyOf(pane)}:${contentKey(content)}:${pane.renderRevision}`,
      pinActionLabel: pinActionLabel(shownBelow, current),
    };
  });
}

/** Every Pinned view in Saved notes, oldest first, whether or not a pane shows it. */
export function selectPinnedViews<T extends WidgetInputs>(state: WorkbenchState<T>): readonly PinnedView<T>[] {
  return read(state).notes.toReversed().map(({ inputs, selection }) => ({ inputs: inputs as T, selection }));
}

/** The Lesson's Saved notes, newest first. The same array until the notes change, so React can tell when to write them. */
export function selectSavedNotes<T extends WidgetInputs>(state: WorkbenchState<T>): readonly SavedNote<T>[] {
  return read(state).notes as readonly SavedNote<T>[];
}

/** The pane that shows a note as a Pinned view, or where the learner's offer of it waits; null when neither. */
export function selectNotePane(state: WorkbenchState, note: SavedNote['id']): PaneKey | null {
  const data = read(state);
  const pane = data.panes.find((candidate) => showsNote(candidate.content, note))
    ?? (data.offer && showsNote(data.offer.content, note) ? data.panes[indexOf(data, data.offer.target)] : undefined);
  return pane ? keyOf(pane) : null;
}

/** The quiet messages about pinning that a pane shows: the Tutor's suggestion to pin
 * its live Widget, and why a pin there saved nothing. */
export type PinFeedback = { readonly suggestion: string | null; readonly full: string | null };
export function selectPinFeedback(state: WorkbenchState, position: PanePosition): PinFeedback {
  const { panes, pinPrompt, notesFull, notes } = read(state);
  const pane = panes[panePositions.indexOf(position)];
  // Two tabs pinning at once can leave more than the limit; the learner deletes enough to pin again.
  const toDelete = notes.length - MAX_SAVED_NOTES + 1;
  return {
    suggestion: pane && pane.content.view === 'live' && pinPrompt?.paneId === pane.id ? 'The Tutor suggests pinning this view to Saved notes.' : null,
    full: pane && notesFull === pane.id && toDelete > 0
      ? `Saved notes already holds ${notes.length} notes for this Lesson. Delete ${toDelete === 1 ? 'one' : toDelete} to pin this view.`
      : null,
  };
}

/** The offer waiting for the learner: the pane it would change, or `new` when accepting opens a pane. */
export type WorkbenchOffer = { readonly at: PanePosition | 'new'; readonly view: PaneView; readonly selection: WidgetSelection };
export function selectOffer(state: WorkbenchState): WorkbenchOffer | null {
  const data = read(state);
  const { offer: pending } = data;
  if (!pending) return null;
  const index = indexOf(data, pending.target);
  return { at: index < 0 ? 'new' : positionAt(index), view: pending.content.view, selection: selectionOf(pending.content) };
}

/** A close question under one Tutor message. */
export type CloseQuestionView = {
  /** `withdrawn` once the pane it asked about has closed or shows something else, or the Tutor asked again. */
  readonly status: 'pending' | 'closed' | 'kept' | 'withdrawn';
  /** Where the pane it asks about is now, or was when the learner answered. */
  readonly at: PanePosition | null;
  readonly view: PaneView;
  readonly text: string;
  /** For a pending question: why it asks, and what closing keeps. */
  readonly detail: string | null;
};

/** The close question under the Tutor message of `turnId`, or null when that message asked none. */
export function selectCloseQuestion(state: WorkbenchState, turnId: string | undefined): CloseQuestionView | null {
  const data = read(state);
  const question = data.closeQuestions.findLast((candidate) => candidate.turnId === turnId);
  if (!question) return null;
  const { view, answer } = question;
  if (answer?.kind === 'closed') {
    return { status: 'closed', at: answer.at, view, text: `You closed the ${answer.at} Widget pane.${view === 'pinned' ? ' Your Pinned view is kept.' : ''}`, detail: null };
  }
  if (answer?.kind === 'kept') return { status: 'kept', at: answer.at, view, text: `You kept the ${answer.at} Widget pane.`, detail: null };
  const open = openQuestion(data, turnId);
  if (!open) return { status: 'withdrawn', at: null, view, text: 'This question no longer applies.', detail: null };
  const at = positionAt(open.index);
  return {
    status: 'pending',
    at,
    view,
    text: `Close the ${at} Widget pane?`,
    detail: view === 'pinned' ? 'It shows your Pinned view, which is kept either way.' : 'You have worked in this Widget, so the Tutor asks first.',
  };
}

/** What a Tutor message did to the Widget panes, or asked about one. */
export type PaneMarkerKind = 'opened' | 'replaced' | 'folded' | 'asked' | 'offered' | 'suggested' | 'annotated';
/** The small marker on a Tutor message that changed a Widget pane or asked about one. */
export type PaneMarker = {
  readonly turnId: string;
  readonly kind: PaneMarkerKind;
  /** What happened, such as "Opened below", "Replaced above" or "Folded away". */
  readonly text: string;
  /** The pane the message acted on, by key, even after it has gone; null when nothing was open there. */
  readonly paneKey: PaneKey | null;
  /** The pane the marker leads to: open, and still showing what the message left there. */
  readonly pane: { readonly key: PaneKey; readonly at: PanePosition } | null;
  /** For a message that replaced or folded away a pane by itself: its Undo, or the quiet line left in its place. */
  readonly undo: PaneUndo | null;
};

/** Undo beside a marker. */
export type PaneUndo = {
  /** `gone` once the learner or the Tutor has changed what the message left there. */
  readonly status: 'available' | 'undone' | 'gone';
  /** "Undo", or the quiet line that replaces the button. */
  readonly text: string;
  /** What undoing brings back. */
  readonly detail: string;
};

const undoText: Record<PaneUndo['status'], string> = { available: 'Undo', undone: 'Undone', gone: 'Can no longer be undone' };

function undoView(data: Data, marker: Marker): PaneUndo | null {
  const { undo: change } = marker;
  if (!change) return null;
  const status = change.done ? 'undone' : undoable(data, marker) ? 'available' : 'gone';
  const now = indexOf(data, change.prior.id);
  const detail = change.kind === 'replace'
    ? `Brings back the Widget this reply replaced in the ${positionAt(now >= 0 ? now : panePositions.length - 1)} pane, as you had it.`
    : `Brings back the ${positionAt(Math.min(change.index, data.panes.length))} Widget pane this reply folded away, as you had it.`;
  return { status, text: undoText[status], detail };
}

const markerWords: Record<PaneMarkerKind, string> = {
  opened: 'Opened',
  replaced: 'Replaced',
  folded: 'Folded away',
  asked: 'Asked before closing',
  offered: 'Offered',
  suggested: 'Suggested a pin',
  annotated: 'Marked a figure',
};

function markerView(data: Data, marker: Marker): PaneMarker {
  const index = indexOf(data, marker.paneId);
  const pane = data.panes[index];
  const leads = pane !== undefined && (marker.content === null || contentKey(pane.content) === marker.content);
  return {
    turnId: marker.turnId,
    kind: marker.kind,
    text: marker.where ? `${markerWords[marker.kind]} ${marker.where}` : markerWords[marker.kind],
    paneKey: marker.paneId === null ? null : keyOfId(marker.paneId),
    pane: leads ? { key: keyOf(pane), at: positionAt(index) } : null,
    undo: undoView(data, marker),
  };
}

/** The marker on the Tutor message of `turnId`, or null when that message changed no pane and asked nothing. */
export function selectMarker(state: WorkbenchState, turnId: string | undefined): PaneMarker | null {
  const data = read(state);
  const marker = data.markers.find((candidate) => candidate.turnId === turnId);
  return marker ? markerView(data, marker) : null;
}

/** Every marker, oldest message first. */
export function selectMarkers(state: WorkbenchState): readonly PaneMarker[] {
  const data = read(state);
  return data.markers.map((marker) => markerView(data, marker));
}

/** What became of the most recent Tutor request; `idle` when none is outstanding. */
export function selectRequestOutcome(state: WorkbenchState): RequestOutcome {
  return read(state).outcome;
}

/** What the Widget panes show, sent with a learner's question. */
export function selectPaneSummary(state: WorkbenchState): PaneSummary {
  const { panes, closed } = read(state);
  return {
    panes: panes.map((pane, index) => {
      const { content } = pane;
      return content.view === 'live'
        ? { pane: positionAt(index), view: 'live', selection: content.selection, inputs: content.inputs, changed: content.changed, annotation: content.annotation }
        : { pane: positionAt(index), view: 'pinned', selection: content.pinned.selection, inputs: content.pinned.inputs, changed: false, annotation: null };
    }),
    closed: closed.slice(-MAX_CLOSED_IN_SUMMARY).map((pane) => selectionOf(pane.content)),
  };
}

/** What to send with a question, and the mark the browser keeps to judge a late reply. */
export type QuestionContext = { readonly paneSummary: PaneSummary; readonly askedAt: WorkbenchMark };
export function selectQuestionContext(state: WorkbenchState): QuestionContext {
  const data = read(state);
  const mark: Mark = { clock: data.clock, paneIds: data.panes.map((pane) => pane.id) };
  return { paneSummary: selectPaneSummary(state), askedAt: mark as unknown as WorkbenchMark };
}

/** The latest open, replace or close, for a polite live region. A new `key` is a new announcement. */
export function selectAnnouncement(state: WorkbenchState): { readonly text: string; readonly key: number } | null {
  const { announcement } = read(state);
  return announcement && { text: announcement.text, key: announcement.seq };
}

/** The messages a pane shows about the Tutor's workspace requests. `top` also serves the
 * "Widget closed" card when no pane is open. */
export type WorkbenchFeedback = {
  readonly answering: string | null;
  readonly failure: string | null;
  readonly retryQuestion: string | null;
  readonly offer: { readonly text: string; readonly of: 'suggestion' | 'pinned-view' } | null;
};

export function selectFeedback(state: WorkbenchState, tutor: { sending: boolean; pane?: PanePosition }): WorkbenchFeedback {
  const data = read(state);
  const { panes, retryQuestion, failure, outcome, offer: pending } = data;
  const here = panePositions.indexOf(tutor.pane ?? 'top');
  const spot = (id: number | null) => Math.max(0, indexOf(data, id));
  const failed = outcome === 'invalid' && spot(failure?.paneId ?? null) === here;
  const answering = panes.length === 0
    ? 'Tutor is answering. Your Widget remains closed.'
    : 'Tutor is answering. Keep exploring your confirmed Widget.';
  const offerText = !pending ? null
    : pending.content.view === 'pinned' ? 'Your Pinned view is kept. Show it here in place of this changed Widget, or keep the Widget.'
    : pending.target === null && panes.length > 0
      ? `The Tutor suggests ${describe(selectionOf(pending.content))} in a Widget pane below. Keep your current work or open the suggestion.`
      : `The Tutor suggests ${describe(selectionOf(pending.content))}. Keep your current work or open the suggestion.`;
  return {
    answering: tutor.sending && here === 0 ? answering : null,
    failure: !failed ? null
      : failure?.kind === 'first' ? 'The first Widget could not be loaded.'
      : 'Widget suggestion could not be loaded. Your existing work is unchanged.',
    retryQuestion: failed ? retryQuestion : null,
    offer: pending && offerText && spot(pending.target) === here
      ? { text: offerText, of: pending.content.view === 'pinned' ? 'pinned-view' : 'suggestion' }
      : null,
  };
}

/** The records to write for the event that produced this state. */
export function selectEvidence(state: WorkbenchState): readonly WorkbenchEvidence[] {
  return read(state).evidence;
}
