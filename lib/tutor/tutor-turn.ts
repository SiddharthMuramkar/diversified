import { parseStatementWidgetInputs, type StatementWidgetInputs } from '../pilot/statement-widget';
import { checkClaimSupport, resolveCitations, type ResolvedCitation } from './citations';
import { TUTOR_LESSON_ID, TUTOR_MODEL, TUTOR_REASONING_EFFORT, type SentPassage } from './corpus';
import { TUTOR_LIMITS } from './quota';

export type { SentPassage };

export type GenerateRequest = {
  readonly lessonId: string;
  readonly question: string;
  readonly passages: readonly SentPassage[];
  /** Validated current Widget inputs, relevant to this turn only. */
  readonly widgetInputs?: StatementWidgetInputs;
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
};

export type TutorEvidence = {
  readonly turnId: string;
  readonly revision: string | null;
  readonly passageIdsSent: readonly string[];
  readonly providerResponseId: string | null;
  readonly providerStatus: string | null;
  readonly model: string;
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
  }) => Promise<SentPassage[]>;
  generate: (request: GenerateRequest) => Promise<GenerateResult>;
  newTurnId: () => string;
  logEvidence: (evidence: TutorEvidence & { status: string }) => void;
};

export type TutorTurnInput = {
  readonly lessonId: string;
  readonly question: string;
  readonly widgetInputs?: unknown;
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
    };

const SUPPORTED_LESSON = TUTOR_LESSON_ID;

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

  if (!input.question || input.question.trim().length === 0 || input.question.length > TUTOR_LIMITS.maxQuestionChars) {
    return finish({ status: 'invalid_request', message: 'Ask a shorter question.' });
  }
  if (input.lessonId !== SUPPORTED_LESSON) return finish({ status: 'unsupported_lesson' });

  // Only validated, relevant current Widget inputs may reach the model.
  let widgetInputs: StatementWidgetInputs | undefined;
  if (input.widgetInputs !== undefined) {
    const parsed = parseStatementWidgetInputs(input.widgetInputs);
    if (!parsed) return finish({ status: 'invalid_request', message: 'Widget inputs were not valid.' });
    widgetInputs = parsed;
  }

  // Verified WorkOS user id before any search or paid work.
  const userId = await deps.getUserId();
  if (!userId) return finish({ status: 'sign_in_required' });

  const quota = await deps.reserveQuota(userId);
  if (!quota.allowed) return finish({ status: 'quota_exhausted', reason: quota.reason });

  try {
    const revision = await deps.getActiveRevision();
    if (!revision) return finish({ status: 'tutor_unavailable' });

    let queryEmbedding: number[];
    try {
      queryEmbedding = await deps.embedQuery(input.question);
    } catch {
      return finish({ status: 'retrieval_unavailable' }, { ...baseEvidence, revision });
    }

    let passages: SentPassage[];
    try {
      passages = await deps.retrieve({ lessonId: input.lessonId, revision, question: input.question, queryEmbedding });
    } catch {
      return finish({ status: 'retrieval_unavailable' }, { ...baseEvidence, revision });
    }

    const evidence: TutorEvidence = { ...baseEvidence, revision, passageIdsSent: passages.map((p) => p.id) };
    if (!passages.length) {
      return finish(
        {
          status: 'no_evidence',
          message:
            'I could not find reviewed filing evidence for that in this Lesson yet. Try asking about Trent’s closing inventory — for example, “What stock did Trent hold on 31 March?” — or check the statement Widget.',
        },
        evidence,
      );
    }

    let generated: GenerateResult;
    try {
      generated = await deps.generate({
        lessonId: input.lessonId,
        question: input.question,
        passages,
        widgetInputs,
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
      model: generated.model || TUTOR_MODEL,
    };
    if (generated.status !== 'completed') return finish({ status: 'incomplete_response' }, withProvider);

    const resolved = resolveCitations(generated.citedPassageIds, passages);
    if ('error' in resolved) return finish({ status: 'citation_invalid' }, withProvider);
    const support = checkClaimSupport(generated.answer, resolved.citations);
    if (!support.ok) return finish({ status: 'citation_invalid' }, withProvider);

    return finish({ status: 'completed', answer: generated.answer, citations: resolved.citations, evidence: withProvider }, withProvider);
  } finally {
    await quota.release().catch(() => undefined);
  }
}
