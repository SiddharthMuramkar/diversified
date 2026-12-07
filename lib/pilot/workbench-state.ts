/** The pilot Lesson workspace's Widget pane rules, as one pure state module.
 *
 * - `initialWorkbenchState(lessonId)` is the state a pilot Lesson opens with.
 * - `tutorRequestEvent(lessonId, reply)` validates a Tutor reply into an event.
 * - `applyWorkbenchEvent(state, event)` returns the next state, or the same
 *   state when the event changes nothing.
 * - The `select…` functions are the only way to read a state.
 *
 * React keeps the side effects: it commits the returned state, writes each
 * `selectEvidence` record to the console, mounts the Widget and reports
 * `rendered` or `renderFailed`. Resizing is not part of this state.
 *
 * A new rule is one event in the union, one handler and one `case`. */

import {
  acceptPreparedOffer,
  annotationVisible,
  applyPreparedRequest,
  editPreparedView,
  initialPreparedView,
  parsePreparedRequest,
  selectionKey,
  selectionsEqual,
  type Annotation,
  type PreparedRequest,
  type PreparedSelection,
  type PreparedView,
} from './prepared-request';
import { buildComposedSaleTimingSpec, type SaleTimingWidgetInputs } from './sale-timing-widget';
import {
  buildComposedStatementSpec,
  composedStatementInputs,
  describeStatementComposition,
  isStatementComposition,
  type ComposedStatementInputs,
} from './statement-composition';
import type { StatementWidgetInputs } from './statement-widget';
import { capturePinSnapshot, pinActionLabel, pinSnapshotsEqual } from './workbench';

export type WidgetInputs = StatementWidgetInputs | SaleTimingWidgetInputs | ComposedStatementInputs;
/** The Widget inputs the Tutor request context accepts. */
export type TutorWidgetInputs = StatementWidgetInputs | SaleTimingWidgetInputs;

/** A frozen copy of a Widget's view, kept beside the live one. */
export type PinnedView<T extends WidgetInputs = WidgetInputs> = Readonly<{ inputs: T; selection: PreparedSelection }>;

/** What became of a Tutor request or a learner action, as written to the console. */
export type WorkbenchOutcome =
  | 'displayed' | 'offered' | 'invalid' | 'ignored' | 'render_failed'
  | 'accepted' | 'declined'
  | 'interaction' | 'closed' | 'reopened';
export type WorkbenchEvidence = {
  readonly turnId: string;
  readonly request?: PreparedRequest | null;
  readonly outcome: WorkbenchOutcome;
};

type TutorTurn = { readonly turnId: string; readonly question: string };

/** From the Tutor. `annotate` carries the Widget inputs that were sent with the learner's question. */
export type TutorEvent = TutorTurn & (
  | { readonly type: 'replace'; readonly selection: PreparedSelection }
  | { readonly type: 'annotate'; readonly annotation: Annotation; readonly sentWidgetInputs: WidgetInputs | undefined }
  | { readonly type: 'invalid' }
);

/** From the learner. "Reset live view" is an `edit` like any other. */
export type LearnerEvent<T extends WidgetInputs = WidgetInputs> =
  | { readonly type: 'edit'; readonly inputs: T }
  | { readonly type: 'close' }
  | { readonly type: 'reopen' }
  | { readonly type: 'pin' }
  | { readonly type: 'removePinnedView' }
  | { readonly type: 'acceptOffer' }
  | { readonly type: 'declineOffer' };

/** From rendering. */
export type RenderEvent = { readonly type: 'rendered' } | { readonly type: 'renderFailed' };

export type WorkbenchEvent<T extends WidgetInputs = WidgetInputs> = TutorEvent | LearnerEvent<T> | RenderEvent;
type EventOf<Type extends WorkbenchEvent['type']> = Extract<WorkbenchEvent, { readonly type: Type }>;

type Data = {
  readonly view: PreparedView;
  readonly pinnedView: PinnedView | null;
  /** The question behind the most recent Tutor request, kept so the learner can ask it again. */
  readonly retryQuestion: string | null;
  /** The turn whose request last rendered; learner actions are recorded against it. */
  readonly sourceTurnId: string | null;
  /** The turn whose request is on offer. */
  readonly offeredTurnId: string | null;
  /** A change shown but not yet confirmed by the renderer, and the view to go back to if it fails. */
  readonly pendingRender: { readonly prior: PreparedView; readonly turnId: string; readonly request: PreparedRequest } | null;
  /** Raised to mount the Widget afresh. */
  readonly renderRevision: number;
  readonly hasRendered: boolean;
  /** Whether the latest failure happened before any Widget had rendered. */
  readonly failure: 'first' | 'update' | null;
  /** What the event that produced this state recorded. */
  readonly evidence: readonly WorkbenchEvidence[];
};

declare const inputsOf: unique symbol;
/** Opaque on purpose: React code and tests read it only through the selectors. */
export type WorkbenchState<T extends WidgetInputs = WidgetInputs> = { readonly [inputsOf]: T };

const read = (state: WorkbenchState): Data => state as unknown as Data;
const seal = <T extends WidgetInputs>(data: Data) => data as unknown as WorkbenchState<T>;

/** The Lesson names its opening Widget; the pane starts open and untouched. */
export function initialWorkbenchState<T extends WidgetInputs = WidgetInputs>(lessonId: string): WorkbenchState<T> {
  return seal<T>({
    view: initialPreparedView(lessonId),
    pinnedView: null,
    retryQuestion: null,
    sourceTurnId: null,
    offeredTurnId: null,
    pendingRender: null,
    renderRevision: 0,
    hasRendered: false,
    failure: null,
    evidence: [],
  });
}

/** The parts of a completed Tutor reply, and of the question it answers, that the workbench reads. */
export type TutorReply = { readonly widgetRequest?: unknown; readonly evidence: { readonly turnId: string } };
export type TutorQuestion = { readonly question: string; readonly widgetInputs?: WidgetInputs };

/** Turn a completed Tutor reply into the event to apply. A reply with no Widget
 * request is not an event, and nothing else in it is read. */
export function tutorRequestEvent(lessonId: string, reply: TutorReply, asked: TutorQuestion): TutorEvent | null {
  if (reply.widgetRequest === undefined) return null;
  const turn = { turnId: reply.evidence.turnId, question: asked.question };
  const request = parsePreparedRequest(lessonId, reply.widgetRequest);
  if (!request) return { type: 'invalid', ...turn };
  if (request.kind === 'annotation') {
    return { type: 'annotate', ...turn, annotation: request, sentWidgetInputs: asked.widgetInputs };
  }
  try {
    if (isStatementComposition(request)) buildComposedStatementSpec(request, composedStatementInputs(request));
    else if (request.kind === 'composed') buildComposedSaleTimingSpec(request);
  } catch {
    return { type: 'invalid', ...turn };
  }
  return { type: 'replace', ...turn, selection: request };
}

/** Every change goes through here, so each new state carries only its own evidence. */
function advance(state: Data, change: Partial<Omit<Data, 'evidence'>>, ...evidence: WorkbenchEvidence[]): Data {
  return { ...state, ...change, evidence };
}

/** Show a change and wait for the renderer to confirm it. Until a Widget has rendered, each change mounts afresh. */
function stageRender(state: Data, view: PreparedView, turnId: string, request: PreparedRequest, ...evidence: WorkbenchEvidence[]): Data {
  const renderRevision = state.hasRendered ? state.renderRevision : state.renderRevision + 1;
  return advance(state, { view, pendingRender: { prior: state.view, turnId, request }, renderRevision }, ...evidence);
}

function failureKind(state: Data): 'first' | 'update' {
  return state.hasRendered ? 'update' : 'first';
}

/** Every Tutor request, valid or not, leaves its question behind for a retry. */
function asked(state: Data, turn: TutorTurn): Data {
  return { ...state, retryQuestion: turn.question };
}

/** A request the pane cannot show changes nothing but the message. */
function refuse(state: Data, turn: TutorTurn, request: PreparedRequest | null): Data {
  const view: PreparedView = { ...state.view, status: 'invalid' };
  return advance(asked(state, turn), { view, failure: failureKind(state) }, { turnId: turn.turnId, request, outcome: 'invalid' });
}

// ---- From the Tutor ----

/** An untouched Widget is replaced; one the learner changed or closed gets an offer instead. */
function replace(state: Data, event: EventOf<'replace'>): Data {
  const { turnId, selection } = event;
  const view = applyPreparedRequest(state.view, selection);
  if (view.status === 'displayed') return stageRender(asked(state, event), view, turnId, selection);
  if (view.status === 'offered') {
    return advance(asked(state, event), { view, offeredTurnId: turnId }, { turnId, request: selection, outcome: 'offered' });
  }
  return refuse(state, event, selection);
}

/** An annotation needs its figure on screen both when the learner asked and now; otherwise it is ignored. */
function annotate(state: Data, event: EventOf<'annotate'>): Data {
  const { turnId, annotation, sentWidgetInputs } = event;
  const seenWhenAsked = !!sentWidgetInputs && annotationVisible(sentWidgetInputs, annotation);
  const view = applyPreparedRequest(state.view, annotation);
  if (seenWhenAsked && view.status === 'displayed') return stageRender(asked(state, event), view, turnId, annotation);
  return advance(asked(state, event), { view: { ...state.view, status: 'ignored' } }, { turnId, request: annotation, outcome: 'ignored' });
}

function invalid(state: Data, event: EventOf<'invalid'>): Data {
  return refuse(state, event, null);
}

// ---- From the learner ----

/** A learner action, recorded only once a Tutor turn has put a Widget on screen. */
function learnerAction(state: Data, view: PreparedView, outcome: WorkbenchOutcome): Data {
  return advance(state, { view }, ...(state.sourceTurnId ? [{ turnId: state.sourceTurnId, outcome }] : []));
}

function edit(state: Data, event: EventOf<'edit'>): Data {
  return learnerAction(state, editPreparedView(state.view, event.inputs), 'interaction');
}

/** Closing marks the Widget as changed and drops any annotation; reopening undoes neither. */
function close(state: Data): Data {
  if (state.view.closed) return state;
  return learnerAction(state, { ...state.view, closed: true, edited: true, annotation: null }, 'closed');
}

function reopen(state: Data): Data {
  if (!state.view.closed) return state;
  return learnerAction(state, { ...state.view, closed: false }, 'reopened');
}

/** One Pinned view at a time: pinning again replaces it. Pinning is not a change to the Widget. */
function pin(state: Data): Data {
  const { inputs, selection } = state.view;
  return advance(state, { pinnedView: capturePinSnapshot({ inputs, selection }) });
}

function removePinnedView(state: Data): Data {
  return state.pinnedView ? advance(state, { pinnedView: null }) : state;
}

/** Accepting opens the suggestion; if it is the Widget already in the pane, the learner's inputs are kept. */
function acceptOffer(state: Data): Data {
  const { view, offeredTurnId } = state;
  if (!view.offer || !offeredTurnId) return state;
  return stageRender({ ...state, offeredTurnId: null }, acceptPreparedOffer(view), offeredTurnId, view.offer, { turnId: offeredTurnId, outcome: 'accepted' });
}

function declineOffer(state: Data): Data {
  const { view, offeredTurnId } = state;
  if (!view.offer || !offeredTurnId) return state;
  return advance(state, { view: { ...view, offer: null, status: 'idle' }, offeredTurnId: null }, { turnId: offeredTurnId, outcome: 'declined' });
}

// ---- From rendering ----

/** Confirms a staged change. With nothing staged and nothing to retry, a successful render clears an old failure. */
function rendered(state: Data): Data {
  const pending = state.pendingRender;
  if (pending) {
    return advance(
      state,
      { hasRendered: true, pendingRender: null, sourceTurnId: pending.request.kind === 'annotation' ? state.sourceTurnId : pending.turnId },
      { turnId: pending.turnId, request: pending.request, outcome: 'displayed' },
    );
  }
  const staleFailure = state.view.status === 'invalid' && !state.retryQuestion;
  if (state.hasRendered && !staleFailure) return state;
  return advance(state, { hasRendered: true, view: staleFailure ? { ...state.view, status: 'idle' } : state.view });
}

/** A failed render never costs the learner their view: the pane goes back to what it showed before. */
function renderFailed(state: Data): Data {
  const failure = failureKind(state);
  const pending = state.pendingRender;
  if (!pending) return advance(state, { view: { ...state.view, status: 'invalid' }, failure });
  return advance(
    state,
    { view: { ...pending.prior, offer: null, status: 'invalid' }, pendingRender: null, renderRevision: state.renderRevision + 1, failure },
    { turnId: pending.turnId, request: pending.request, outcome: 'render_failed' },
  );
}

// ---- Interface ----

function transition(state: Data, event: WorkbenchEvent): Data {
  switch (event.type) {
    case 'replace': return replace(state, event);
    case 'annotate': return annotate(state, event);
    case 'invalid': return invalid(state, event);
    case 'edit': return edit(state, event);
    case 'close': return close(state);
    case 'reopen': return reopen(state);
    case 'pin': return pin(state);
    case 'removePinnedView': return removePinnedView(state);
    case 'acceptOffer': return acceptOffer(state);
    case 'declineOffer': return declineOffer(state);
    case 'rendered': return rendered(state);
    case 'renderFailed': return renderFailed(state);
  }
}

export function applyWorkbenchEvent<T extends WidgetInputs>(state: WorkbenchState<T>, event: WorkbenchEvent<T>): WorkbenchState<T> {
  return seal<T>(transition(read(state), event));
}

/** What the Widget pane renders. A new `renderKey` means the Widget must be mounted afresh. */
export type WidgetPane<T extends WidgetInputs = WidgetInputs> = {
  readonly closed: boolean;
  readonly inputs: T;
  readonly selection: PreparedSelection;
  readonly annotation: Annotation | null;
  readonly renderKey: string;
};

export function selectWidgetPane<T extends WidgetInputs>(state: WorkbenchState<T>): WidgetPane<T> {
  const { view, renderRevision } = read(state);
  return {
    closed: view.closed,
    inputs: view.inputs as T,
    selection: view.selection,
    annotation: view.annotation,
    renderKey: `${selectionKey(view.selection)}:${renderRevision}`,
  };
}

export function selectPinnedView<T extends WidgetInputs>(state: WorkbenchState<T>): PinnedView<T> | null {
  return read(state).pinnedView as PinnedView<T> | null;
}

/** Pinning over a Pinned view that differs from the live view is labelled as a replacement. */
export function selectPinActionLabel(state: WorkbenchState): ReturnType<typeof pinActionLabel> {
  const { pinnedView, view } = read(state);
  const pinnedIsLive = !!pinnedView && pinSnapshotsEqual(pinnedView.inputs, view.inputs) && selectionsEqual(pinnedView.selection, view.selection);
  return pinActionLabel(pinnedView !== null, pinnedIsLive);
}

/** The Tutor's suggestion waiting for the learner to accept or decline. */
export function selectOffer(state: WorkbenchState): PreparedSelection | null {
  return read(state).view.offer;
}

/** What became of the most recent Tutor request; `idle` when none is outstanding. */
export function selectRequestOutcome(state: WorkbenchState): PreparedView['status'] {
  return read(state).view.status;
}

/** The Widget inputs sent with a learner's question; none while the Widget is
 * closed, and none while it shows a Lesson 1 Composed Widget, whose year means
 * nothing to the Tutor without its blocks. */
export function selectTutorWidgetInputs(state: WorkbenchState): TutorWidgetInputs | undefined {
  const { view } = read(state);
  return view.closed || isStatementComposition(view.selection) ? undefined : (view.inputs as TutorWidgetInputs);
}

/** The messages the pane shows about the Tutor's Widget requests. */
export type WorkbenchFeedback = {
  readonly answering: string | null;
  readonly failure: string | null;
  readonly retryQuestion: string | null;
  readonly offer: string | null;
};

export function selectFeedback(state: WorkbenchState, tutor: { sending: boolean }): WorkbenchFeedback {
  const { view, retryQuestion, failure } = read(state);
  const { offer, closed } = view;
  const invalid = view.status === 'invalid';
  const answering = closed
    ? 'Tutor is answering. Your Widget remains closed.'
    : 'Tutor is answering. Keep exploring your confirmed Widget.';
  return {
    answering: tutor.sending ? answering : null,
    failure: !invalid ? null
      : failure === 'first' ? 'The first Widget could not be loaded.'
      : 'Widget suggestion could not be loaded. Your existing work is unchanged.',
    retryQuestion: invalid ? retryQuestion : null,
    offer: offer && `The Tutor suggests ${
      isStatementComposition(offer) ? `a composed view of ${describeStatementComposition(offer)}`
      : `${offer.kind === 'composed' ? 'a composed view of ' : ''}${offer.preset.replaceAll('-', ' ')}`
    }. Keep your current work or open the suggestion.`,
  };
}

/** The records to write for the event that produced this state. */
export function selectEvidence(state: WorkbenchState): readonly WorkbenchEvidence[] {
  return read(state).evidence;
}
