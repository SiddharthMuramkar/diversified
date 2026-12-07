/** Saved notes: the learner's Pinned views, kept per Lesson in this browser so a
 * Pinned view outlives its Widget pane and survives a reload.
 *
 * - `savedNote(selection, inputs, line)` makes a frozen note with its identity and caption.
 * - `readSavedNotes` and `writeSavedNotes` move a Lesson's notes in and out of
 *   browser storage under a versioned key. What comes back is untrusted: each
 *   note is checked with the Lesson's strict schemas, and anything that does not
 *   parse is ignored.
 *
 * Notes stay in this browser. The Tutor sees only what the Widget panes show,
 * never this list (see `workspace-request.ts`). */

import { z } from 'zod';
import { selectionKey, selectionSchema, type PreparedSelection } from './prepared-request';
import { describeStatementComposition, isStatementComposition, type StatementCompositionLeaf } from './statement-composition';
import { resolveTrentStatementView } from './statement-widget';
import { TRENT_ISSUER, type TrentStatementKey, type TrentYear } from './trent-accounts';
import { formatRupees, getHypotheticalSaleScenario, HYPOTHETICAL_ORDER_AMOUNT_RUPEES, TRENT_REVENUE_FILING } from './trent-revenue';
import { capturePinSnapshot } from './workbench';
import { reviewedStatements } from './widget-contract';
import { inputsFit, inputsSchema, type WidgetInputs } from './workspace-request';

export const SAVED_NOTES_VERSION = 1 as const;
/** A Lesson keeps at most this many notes. At the limit, pinning saves nothing. */
export const MAX_SAVED_NOTES = 50;
/** The learner's own line on a note. */
export const MAX_NOTE_LINE_LENGTH = 140;

/** A learner line cut to `MAX_NOTE_LINE_LENGTH` UTF-16 units (as an input's `maxlength`
 * counts them), leaving out a character that would be split. */
export function fitNoteLine(line: string): string {
  if (line.length <= MAX_NOTE_LINE_LENGTH) return line;
  const cut = line.slice(0, MAX_NOTE_LINE_LENGTH);
  return /[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut;
}

/** The browser storage key for one Lesson's notes. */
export function savedNotesKey(lessonId: string): string {
  return `diversify-pilot-notes:${lessonId}:v${SAVED_NOTES_VERSION}`;
}

/** A Pinned view kept in Saved notes: the frozen selection, its committed inputs,
 * an automatic caption and the learner's optional line. `id` is the view itself,
 * so one view is kept once. */
export type SavedNote<T extends WidgetInputs = WidgetInputs> = Readonly<{
  id: string;
  selection: PreparedSelection;
  inputs: T;
  caption: string;
  line: string;
}>;

/** What a Pinned view shows, in words the learner and the Tutor both read. */
export type PinnedViewDescription = {
  readonly company: string;
  /** The statement or scenario. */
  readonly shows: string;
  /** The year or years, oldest first. */
  readonly years: readonly string[];
  readonly source: string;
};

const fiscalYear: Record<TrentYear, string> = { '2025': 'FY 2024–25', '2026': 'FY 2025–26' };
const yearOrder = (a: TrentYear, b: TrentYear) => Number(a) - Number(b);

/** "PDF p. 213" or "PDF pp. 213 and 215", from reviewed source labels. */
function sourcePages(labels: readonly string[]): string {
  const pages = [...new Set(labels.flatMap((label) => [...label.matchAll(/PDF p\. (\d+)/g)].map((match) => Number(match[1]))))]
    .sort((a, b) => a - b);
  return pages.length === 1 ? `PDF p. ${pages[0]}` : `PDF pp. ${pages.slice(0, -1).join(', ')} and ${pages.at(-1)}`;
}

/** The statements a Lesson 1 block reads, and the years it shows at the learner's year. */
function blockReads(leaf: StatementCompositionLeaf, year: TrentYear | null): { statements: TrentStatementKey[]; years: TrentYear[] } {
  switch (leaf.kind) {
    case 'statement-lines': return { statements: [leaf.statement], years: [...leaf.years] };
    case 'year-compare': return { statements: [leaf.statement], years: ['2025', '2026'] };
    case 'balance-check': return { statements: ['balance'], years: year ? [year] : [] };
    case 'cash-walk': return { statements: ['cash', 'balance'], years: year ? [year] : [] };
  }
}

/** Company, statement or scenario, year or years, and source page of a view. */
export function describePinnedView(selection: PreparedSelection, inputs: WidgetInputs): PinnedViewDescription {
  if (isStatementComposition(selection)) {
    const year = 'year' in inputs ? inputs.year : null;
    const reads = selection.blocks.flatMap((block) => (block.kind === 'group' ? block.children : [block])).map((leaf) => blockReads(leaf, year));
    return {
      company: TRENT_ISSUER,
      shows: `Composed view: ${describeStatementComposition(selection)}`,
      years: [...new Set(reads.flatMap((read) => read.years))].sort(yearOrder).map((shown) => fiscalYear[shown]),
      source: sourcePages(reads.flatMap((read) => read.statements).map((key) => reviewedStatements[key].sourceLabel)),
    };
  }
  if ('statement' in inputs) {
    const view = resolveTrentStatementView(inputs);
    return { company: view.issuer, shows: view.title, years: view.columnHeaders.map((header) => header.label), source: sourcePages([view.sourceLabel]) };
  }
  if ('scenarioId' in inputs) {
    const order = `hypothetical ${formatRupees(HYPOTHETICAL_ORDER_AMOUNT_RUPEES)} order: ${getHypotheticalSaleScenario(inputs.scenarioId).label}`;
    return {
      company: TRENT_REVENUE_FILING.issuer,
      shows: selection.kind === 'composed' ? `Composed view of the ${order}` : `${order[0].toUpperCase()}${order.slice(1)}`,
      years: [fiscalYear['2026']],
      source: sourcePages([TRENT_REVENUE_FILING.sources.policy.label]),
    };
  }
  throw new Error('These inputs do not belong to a pilot Widget.');
}

/** company · statement or scenario · year or years · source page */
export function pinnedViewCaption(description: PinnedViewDescription): string {
  return [description.company, description.shows, description.years.join(' and '), description.source].join(' · ');
}

/** A note's identity: the view itself, whatever order its inputs were written in. */
export function noteId(selection: PreparedSelection, inputs: WidgetInputs): string {
  const entries = Object.entries(inputs).sort(([a], [b]) => a.localeCompare(b));
  return `${selectionKey(selection)}#${entries.map(([key, value]) => `${key}=${String(value)}`).join(';')}`;
}

/** A frozen note of this view. Later edits to the live Widget cannot change it. */
export function savedNote<T extends WidgetInputs>(selection: PreparedSelection, inputs: T, line = ''): SavedNote<T> {
  const frozen = capturePinSnapshot({ selection, inputs });
  return Object.freeze({
    id: noteId(selection, inputs),
    selection: frozen.selection,
    inputs: frozen.inputs as T,
    caption: pinnedViewCaption(describePinnedView(selection, inputs)),
    line,
  });
}

// ---- Two tabs ----

/** The same notes, lines and order. */
export const sameSavedNotes = (a: readonly SavedNote[], b: readonly SavedNote[]) =>
  a.length === b.length && a.every((note, index) => note.id === b[index].id && note.line === b[index].line);

/** This tab's notes brought together with what storage holds now, judged against
 * `base`: the list this tab last read from or wrote to storage (null before its first read).
 * - A note storage lacks was deleted in another tab if this tab had seen it there;
 *   otherwise it was pinned here and is kept. So a deletion sticks in every tab.
 * - A note only storage holds was deleted here if this tab had seen it; otherwise it
 *   was pinned in another tab and is kept.
 * - A note both hold keeps this tab's line if only this tab changed it since `base`,
 *   and storage's line otherwise.
 * Notes pinned here come first, then storage's order. Nothing is dropped to keep
 * within `MAX_SAVED_NOTES`: two tabs pinning at once can take a Lesson past it, and
 * then pinning is refused until the learner deletes enough notes.
 * Returns `stored` itself when that is the result, then `here` itself, so callers can
 * tell when there is nothing to write. */
export function mergeSavedNotes(here: readonly SavedNote[], stored: readonly SavedNote[], base: readonly SavedNote[] | null): readonly SavedNote[] {
  const seen = (id: string) => base?.find((note) => note.id === id);
  const mine = new Map(here.map((note) => [note.id, note]));
  const inStorage = new Set(stored.map((note) => note.id));
  const pinnedHere = here.filter((note) => !inStorage.has(note.id) && !seen(note.id));
  const kept = stored.flatMap((note) => {
    const held = mine.get(note.id);
    const before = seen(note.id);
    if (!held) return before ? [] : [note];
    return [before && held.line !== before.line && note.line === before.line ? held : note];
  });
  const merged = [...pinnedHere, ...kept];
  return sameSavedNotes(merged, stored) ? stored : sameSavedNotes(merged, here) ? here : merged;
}

// ---- Browser storage ----

/** The part of `localStorage` notes use, so tests can pass a stub. */
export type NotesStorage = Pick<Storage, 'getItem' | 'setItem'>;
/** `memory-only`: notes work for this visit but will not survive a reload. */
export type NotesStorageStatus = 'local' | 'memory-only';
export type SavedNotesRead =
  | { readonly status: 'local'; readonly notes: readonly SavedNote[] }
  | { readonly status: 'memory-only'; readonly notes: readonly [] };

const storedEnvelope = z.strictObject({ version: z.literal(SAVED_NOTES_VERSION), notes: z.array(z.unknown()) });

/** A Lesson's notes from stored JSON, in stored order (newest first). Legacy or
 * malformed data gives no notes; within valid data, a note that no longer parses
 * for this Lesson is dropped and the rest are kept, one per view. A list longer than
 * `MAX_SAVED_NOTES` (two tabs pinning at once) is read whole, never cut. */
export function parseSavedNotes(lessonId: string, raw: unknown): readonly SavedNote[] {
  const envelope = storedEnvelope.safeParse(raw);
  if (!envelope.success) return [];
  const noteSchema = z.strictObject({
    selection: selectionSchema(lessonId),
    inputs: inputsSchema(lessonId),
    line: z.string().max(MAX_NOTE_LINE_LENGTH),
  }).refine(({ selection, inputs }) => inputsFit(selection, inputs));
  const notes: SavedNote[] = [];
  for (const entry of envelope.data.notes) {
    const parsed = noteSchema.safeParse(entry);
    if (!parsed.success) continue;
    const note = savedNote(parsed.data.selection, parsed.data.inputs, parsed.data.line);
    if (!notes.some((kept) => kept.id === note.id)) notes.push(note);
  }
  return notes;
}

/** Read a Lesson's notes. Storage that cannot be reached gives `memory-only`. */
export function readSavedNotes(lessonId: string, storage: () => NotesStorage): SavedNotesRead {
  let raw: string | null;
  try {
    raw = storage().getItem(savedNotesKey(lessonId));
  } catch {
    return { status: 'memory-only', notes: [] };
  }
  if (raw === null) return { status: 'local', notes: [] };
  try {
    return { status: 'local', notes: parseSavedNotes(lessonId, JSON.parse(raw)) };
  } catch {
    return { status: 'local', notes: [] };
  }
}

/** Write a Lesson's notes. A refusal (no storage, or it is full) gives `memory-only`. */
export function writeSavedNotes(lessonId: string, notes: readonly SavedNote[], storage: () => NotesStorage): NotesStorageStatus {
  const stored = { version: SAVED_NOTES_VERSION, notes: notes.map(({ selection, inputs, line }) => ({ selection, inputs, line })) };
  try {
    storage().setItem(savedNotesKey(lessonId), JSON.stringify(stored));
    return 'local';
  } catch {
    return 'memory-only';
  }
}

// ---- One tab at a time ----

/** The part of the Web Locks API (`navigator.locks`) Saved notes use. */
export type NotesLocks = { request(name: string, callback: () => void): Promise<unknown> };

/** Runs `turn` while this tab holds the Lesson's Saved notes lock, so open tabs read,
 * merge and write one at a time and none writes over a note another tab has just
 * pinned. Without Web Locks the turn runs at once; if the lock cannot be taken, it
 * still runs. */
export function withSavedNotesLock(lessonId: string, turn: () => void, locks: NotesLocks | undefined): void {
  let ran = false;
  const take = () => {
    ran = true;
    turn();
  };
  if (!locks) return take();
  locks.request(savedNotesKey(lessonId), take).catch(() => {
    if (!ran) take();
  });
}

/** What one tab holds of a Lesson's Saved notes when its turn at storage comes. */
export type NotesTab = {
  /** The list this tab last read from or wrote to storage; null before its first read. */
  readonly base: readonly SavedNote[] | null;
  /** This tab's notes now. */
  readonly notes: () => readonly SavedNote[];
  /** Bring what storage holds into this tab's notes, judged against `base` (`mergeSavedNotes`). */
  readonly merge: (stored: readonly SavedNote[], base: readonly SavedNote[] | null) => void;
};

/** One tab's turn at storage: what another tab wrote since this tab's base is merged in
 * first, then this tab's notes are written unless storage already holds them. Returns
 * the tab's new base and whether storage took the notes. */
export function storeSavedNotes(lessonId: string, tab: NotesTab, storage: () => NotesStorage): { base: readonly SavedNote[]; status: NotesStorageStatus } {
  const read = readSavedNotes(lessonId, storage);
  if (read.status === 'local' && tab.base !== null && !sameSavedNotes(read.notes, tab.base)) tab.merge(read.notes, tab.base);
  const notes = tab.notes();
  if (read.status === 'local' && sameSavedNotes(notes, read.notes)) return { base: notes, status: 'local' };
  return { base: notes, status: writeSavedNotes(lessonId, notes, storage) };
}
