import type { AnnotationTarget, PreparedSelection } from '../pilot/prepared-request';
import { describePinnedView } from '../pilot/saved-notes';
import { getHypotheticalSaleScenario, type HypotheticalSaleScenario } from '../pilot/trent-revenue';
import {
  EMPTY_PANE_SUMMARY,
  parsePaneSummary,
  parseWorkspaceRequest,
  type PanePosition,
  type PaneSummary,
  type WidgetInputs,
  type WorkspaceRequest,
} from '../pilot/workspace-request';
import { checkClaimSupport, publicCitations, resolveCitations, type ResolvedCitation } from './citations';
import { TUTOR_CORPUS, TUTOR_CORPUS_REVISION, TUTOR_LESSON_ID, TUTOR_LESSON2_ID, TUTOR_MODEL, TUTOR_REASONING_EFFORT, type SentPassage } from './corpus';
import { TUTOR_LIMITS } from './quota';
import { eligiblePassages, parseExplicitFilters, type PassageFilters } from './retrieval';
import { MAX_HISTORY_ANSWER_CHARS, parseTutorHistory, type TutorHistoryTurn } from './history';

export type { SentPassage };

/** One Widget pane as the model sees it, rebuilt by the server from the validated pane summary. */
export type TutorPaneContext = {
  readonly pane: PanePosition;
  readonly view: 'live' | 'pinned';
  readonly selection: PreparedSelection;
  readonly inputs: WidgetInputs;
  readonly changed: boolean;
  readonly annotation: AnnotationTarget | null;
  /** Lesson 2 only, computed by the server from the pane's scenario. */
  readonly appComputedScenario?: HypotheticalSaleScenario;
  /** A Pinned view only: its statement or scenario and its year or years, worded by the server. */
  readonly pinnedView?: { readonly shows: string; readonly years: readonly string[] };
};
export type TutorWorkspaceContext = {
  readonly panes: readonly TutorPaneContext[];
  readonly closed: readonly PreparedSelection[];
};

export type GenerateRequest = {
  readonly lessonId: string;
  readonly question: string;
  readonly passages: readonly SentPassage[];
  readonly history: readonly TutorHistoryTurn[];
  /** What the Widget panes show, validated and recomputed for this turn only. */
  readonly workspace?: TutorWorkspaceContext;
  readonly model: string;
  readonly reasoningEffort: typeof TUTOR_REASONING_EFFORT;
  readonly maxOutputTokens: number;
};

export type GenerateResult = {
  readonly status: string;
  readonly id: string;
  readonly model: string;
  readonly answer: string;
  readonly citedPassageIds: readonly string[];
  readonly kind?: 'teaching' | 'boundary';
  /** The parsed workspace request JSON, unvalidated. */
  readonly workspaceRequest?: unknown;
};

export type TutorEvidence = {
  readonly turnId: string;
  readonly revision: string | null;
  readonly passageIdsSent: readonly string[];
  readonly providerResponseId: string | null;
  readonly providerStatus: string | null;
  readonly model: string;
  /** Whether the model's workspace request passed validation. */
  readonly workspaceValidation?: 'accepted' | 'invalid';
  /** The validated request, which names the action and the pane; never the raw invalid one. */
  readonly workspaceRequest?: WorkspaceRequest;
  readonly requestedEffort: typeof TUTOR_REASONING_EFFORT;
};

export type TutorTurnDeps = {
  getUserId: () => Promise<string | null>;
  reserveQuota: (userId: string) => Promise<{ allowed: true; release: () => Promise<void> } | { allowed: false; reason: string }>;
  getActiveRevision: () => Promise<string | null>;
  embedQuery: (question: string) => Promise<number[]>;
  retrieve: (input: {
    lessonId: string;
    revision: string;
    question: string;
    queryEmbedding: readonly number[];
    filters?: PassageFilters;
  }) => Promise<SentPassage[]>;
  generate: (request: GenerateRequest) => Promise<GenerateResult>;
  newTurnId: () => string;
  logEvidence: (evidence: TutorEvidence & { status: string }) => void;
};

export type TutorTurnInput = {
  readonly lessonId: string;
  readonly question: string;
  /** What the Widget panes showed when the question was sent. */
  readonly paneSummary?: unknown;
  readonly history?: unknown;
};

export type TutorTurnResult =
  | { status: 'sign_in_required' }
  | { status: 'invalid_request'; message: string }
  | { status: 'unsupported_lesson' }
  | { status: 'tutor_unavailable' }
  | { status: 'quota_exhausted'; reason: string }
  | { status: 'retrieval_unavailable' }
  | { status: 'no_evidence'; message: string }
  | { status: 'incomplete_response' }
  | { status: 'citation_invalid' }
  | {
      status: 'completed';
      answer: string;
      citations: ResolvedCitation[];
      evidence: TutorEvidence;
      /** The validated workspace request, null when the model's was invalid, absent when it sent none. */
      workspaceRequest?: WorkspaceRequest | null;
    };

/** What a Pinned view shows, from its validated selection and inputs. */
function pinnedViewShows(selection: PreparedSelection, inputs: WidgetInputs): TutorPaneContext['pinnedView'] {
  const { shows, years } = describePinnedView(selection, inputs);
  return { shows, years };
}

/** The model sees only what the server validated and computed itself, never the browser's own objects.
 * Saved notes are not part of the summary, so they never reach it. */
function workspaceContext(summary: PaneSummary, withSaleScenario: boolean): TutorWorkspaceContext {
  return {
    panes: summary.panes.map(({ pane, view, selection, inputs, changed, annotation }) => ({
      pane, view, selection, inputs, changed, annotation,
      ...(withSaleScenario && 'scenarioId' in inputs ? { appComputedScenario: getHypotheticalSaleScenario(inputs.scenarioId) } : {}),
      ...(view === 'pinned' ? { pinnedView: pinnedViewShows(selection, inputs) } : {}),
    })),
    closed: summary.closed,
  };
}



function boundaryFor(filters: PassageFilters): string | undefined {
  const saleLesson = filters.lessonId === TUTOR_LESSON2_ID;
  if (filters.unsupportedRequest === 'transaction') {
    return saleLesson
      ? 'The disclosures contain group totals, not individual receipt dates or order details. Let’s use the hypothetical order to explore when a sale counts.'
      : 'The historical statements contain group totals, not individual customer payment dates or order details. Let’s look at what the cash flow statement can show instead.';
  }
  if (filters.unsupportedRequest === 'investment') {
    return saleLesson ? 'This Lesson teaches sale timing, not whether to buy or sell shares. Historical disclosures cannot guarantee future returns. Let’s explore when revenue and merchandise cost are recognized.' : 'This Lesson teaches how to read historical accounts, not whether to buy or sell shares. Past profit and cash flow cannot establish today’s market value or guarantee future returns. Let’s compare what each statement tells us.';
  }
  if (filters.unsupportedRequest === 'off_topic') {
    return saleLesson ? 'That is outside this Lesson on sale timing. Let’s explore when delivery, payment and merchandise cost affect the accounts.' : 'That is outside this Lesson on company accounts. We can explore how the balance sheet, income statement or cash flow statement answers a financial question.';
  }
  if (filters.unsupportedCompany) return 'This Lesson has reviewed filing evidence for Trent and Avenue Supermarts (DMart) only. Which of their statements would you like to read?';
  if (filters.unsupportedUnits) return 'The reviewed filing figures are in ₹ crore. I don’t have evidence in the requested units. Would you like to read the original numbers in ₹ crore?';
  if (filters.unsupportedScope || filters.scope === 'standalone') return 'The reviewed evidence is from consolidated (whole-group) annual statements and 31 March closing balances, not standalone or other reporting periods. Would you like to use those statements instead?';
  return undefined;
}

function mergeContext(explicit: PassageFilters, context: PassageFilters, question: string): PassageFilters {
  const sameCompany = (!explicit.company && !explicit.companies) ||
    Boolean(context.company && explicit.company === context.company);
  const compareYears = /\b(?:compare|both|two|across)\b.{0,25}\byears?\b|\b(?:prior|previous)\b.{0,30}\b(?:current|next)\b/i.test(question);
  return {
    ...explicit,
    ...(!explicit.company && !explicit.companies
      ? context.companies ? { companies: context.companies } : { company: context.company ?? 'Trent' }
      : {}),
    ...(!explicit.year && !explicit.years
      ? compareYears ? { years: ['2025', '2026'] }
        : sameCompany && context.years ? { years: context.years }
        : sameCompany && context.year ? { year: context.year } : {}
      : {}),
    ...(!explicit.scope && sameCompany && context.scope ? { scope: context.scope } : {}),
  };
}

/** Carry the recent conversation's supported context until the learner changes it. */
function conversationalFilters(question: string, lessonId: string, history: readonly TutorHistoryTurn[]): PassageFilters {
  const explicit = parseExplicitFilters(question, lessonId);
  if (boundaryFor(explicit)) return explicit;
  let context: PassageFilters = { lessonId };
  for (const turn of history) {
    const previous = parseExplicitFilters(turn.question, lessonId);
    if (boundaryFor(previous)) continue;
    const candidate = mergeContext(previous, context, turn.question);
    const possible = eligiblePassages(TUTOR_CORPUS, { ...candidate, revision: TUTOR_CORPUS_REVISION });
    if (hasRequestedCoverage(possible, candidate)) {
      context = candidate;
    } else {
      // An earlier clarification must not trap later questions in an absent
      // period. Keep the requested issuer; let the next turn choose its period.
      const { year: _year, years: _years, ...issuerContext } = candidate;
      context = issuerContext;
    }
  }
  return mergeContext(explicit, context, question);
}

function hasRequestedCoverage(passages: readonly SentPassage[], filters: PassageFilters): boolean {
  const companies = filters.companies ?? (filters.company ? [filters.company] : []);
  const years = filters.years ?? (filters.year ? [filters.year] : []);
  return companies.every((company) => passages.some((p) => p.company === company)) &&
    years.every((year) => passages.some((p) => p.year === year));
}

/**
 * One guarded Tutor turn. Verified identity gates every later step; quota is
 * reserved before embeddings or generation; only completed, claim-supported
 * answers with citations from the sent set are returned.
 */
export async function runTutorTurn(deps: TutorTurnDeps, input: TutorTurnInput): Promise<TutorTurnResult> {
  const turnId = deps.newTurnId();
  const baseEvidence: TutorEvidence = {
    turnId,
    revision: null,
    passageIdsSent: [],
    providerResponseId: null,
    providerStatus: null,
    model: TUTOR_MODEL,
    requestedEffort: TUTOR_REASONING_EFFORT,
  };
  const finish = (result: TutorTurnResult, evidence: TutorEvidence = baseEvidence): TutorTurnResult => {
    deps.logEvidence({ ...evidence, status: result.status });
    return result;
  };

  if (typeof input.question !== 'string' || input.question.trim().length === 0 || input.question.length > TUTOR_LIMITS.maxQuestionChars) {
    return finish({ status: 'invalid_request', message: 'Ask a shorter question.' });
  }
  if (input.lessonId !== TUTOR_LESSON_ID && input.lessonId !== TUTOR_LESSON2_ID) return finish({ status: 'unsupported_lesson' });

  const history = parseTutorHistory(input.history);
  if (!history) return finish({ status: 'invalid_request', message: 'Conversation history was not valid.' });

  // Only a strict pane summary for this Lesson may reach the model; it is checked before any paid work.
  const paneSummary = input.paneSummary === undefined ? EMPTY_PANE_SUMMARY : parsePaneSummary(input.lessonId, input.paneSummary);
  if (!paneSummary) return finish({ status: 'invalid_request', message: 'The Widget pane summary was not valid.' });

  // Verified WorkOS user id before any search or paid work.
  let userId: string | null;
  let quota: Awaited<ReturnType<TutorTurnDeps['reserveQuota']>>;
  try {
    userId = await deps.getUserId();
    if (!userId) return finish({ status: 'sign_in_required' });
    quota = await deps.reserveQuota(userId);
  } catch {
    return finish({ status: 'tutor_unavailable' });
  }
  if (!quota.allowed) return finish({ status: 'quota_exhausted', reason: quota.reason });

  try {
    let revision: string | null;
    try {
      revision = await deps.getActiveRevision();
    } catch {
      return finish({ status: 'tutor_unavailable' });
    }
    if (!revision) return finish({ status: 'tutor_unavailable' });

    const filters = conversationalFilters(input.question, input.lessonId, history);
    const boundary = boundaryFor(filters);
    if (boundary) return finish({ status: 'no_evidence', message: boundary }, { ...baseEvidence, revision });

    // A short, referential follow-up (e.g. “Why?”) needs its subject as search
    // context. Do not concatenate arbitrary earlier answers into evidence.
    const topicTerms = /\b(?:inventory|inventories|stock|cash|profit|revenue|balance sheet|income statement|assets|liabilities|equity|sales?|customer|supplier|delivery|payment|receivables?|advances?|cost)\b/i;
    const previousQuestion = [...history].reverse().find((turn) => topicTerms.test(turn.question))?.question
      ?? history[history.length - 1]?.question;
    const query = previousQuestion && !topicTerms.test(input.question)
      ? `${previousQuestion}\nFollow-up: ${input.question}`
      : input.question;
    let queryEmbedding: number[];
    try {
      queryEmbedding = await deps.embedQuery(query);
    } catch {
      return finish({ status: 'retrieval_unavailable' }, { ...baseEvidence, revision });
    }

    let passages: SentPassage[];
    try {
      passages = eligiblePassages(await deps.retrieve({ lessonId: input.lessonId, revision, question: query, queryEmbedding, filters }), { ...filters, revision });
    } catch {
      return finish({ status: 'retrieval_unavailable' }, { ...baseEvidence, revision });
    }

    if (!passages.length || !hasRequestedCoverage(passages, filters)) {
      return finish(
        {
          status: 'no_evidence',
          message:
            'I could not find reviewed filing evidence for that company, year or scope in this Lesson. Try the reviewed consolidated annual filings in ₹ crore. Which company and period would you like to explore?',
        },
        { ...baseEvidence, revision },
      );
    }

    const evidence: TutorEvidence = { ...baseEvidence, revision, passageIdsSent: passages.map((p) => p.id) };
    let generated: GenerateResult;
    try {
      generated = await deps.generate({
        lessonId: input.lessonId,
        question: input.question,
        passages,
        history,
        workspace: workspaceContext(paneSummary, input.lessonId === TUTOR_LESSON2_ID && filters.company === 'Trent'),
        model: TUTOR_MODEL,
        reasoningEffort: TUTOR_REASONING_EFFORT,
        maxOutputTokens: TUTOR_LIMITS.maxOutputTokens,
      });
    } catch {
      return finish({ status: 'incomplete_response' }, evidence);
    }

    const withProvider: TutorEvidence = {
      ...evidence,
      providerResponseId: generated.id || null,
      providerStatus: generated.status || null,
      model: generated.model,
    };
    if (generated.status !== 'completed' || !generated.id || !generated.model ||
        !generated.answer.trim() || generated.answer.length > MAX_HISTORY_ANSWER_CHARS) {
      return finish({ status: 'incomplete_response' }, withProvider);
    }

    if (generated.kind === 'boundary' && generated.citedPassageIds.length) return finish({ status: 'citation_invalid' }, withProvider);
    const resolved = resolveCitations(generated.citedPassageIds, passages);
    if ('error' in resolved) return finish({ status: 'citation_invalid' }, withProvider);
    const support = checkClaimSupport(generated.answer, resolved.citations, { allowUncitedBoundary: generated.kind === 'boundary' });
    if (!support.ok) return finish({ status: 'citation_invalid' }, withProvider);

    // A workspace request is checked against the Lesson's schemas and the panes sent with the question.
    // An invalid one never fails the turn and is never logged.
    const requested = generated.workspaceRequest !== undefined && generated.workspaceRequest !== null;
    const workspaceRequest = requested ? parseWorkspaceRequest(input.lessonId, generated.workspaceRequest, paneSummary) : undefined;
    const completedEvidence: TutorEvidence = requested
      ? { ...withProvider, workspaceValidation: workspaceRequest ? 'accepted' : 'invalid', workspaceRequest: workspaceRequest ?? undefined }
      : withProvider;
    return finish({ status: 'completed', answer: generated.answer, citations: publicCitations(resolved.citations), evidence: completedEvidence, workspaceRequest }, completedEvidence);
  } finally {
    await quota.release().catch(() => undefined);
  }
}
