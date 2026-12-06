import type { TutorTurnInput, TutorTurnResult } from './tutor-turn';

const HTTP_STATUS: Record<TutorTurnResult['status'], number> = {
  sign_in_required: 401,
  invalid_request: 400,
  unsupported_lesson: 400,
  tutor_unavailable: 503,
  quota_exhausted: 429,
  retrieval_unavailable: 503,
  no_evidence: 200,
  incomplete_response: 502,
  citation_invalid: 502,
  completed: 200,
};

// Four bounded history turns, a current question and small Widget inputs;
// allow for UTF-8/JSON escaping but never buffer an unbounded request.
const MAX_BODY_BYTES = 128_000;

export type TutorHttpDeps = {
  authenticate: () => Promise<{ userId: string | null; headers?: Headers }>;
  configured: () => boolean;
  run: (userId: string, input: TutorTurnInput) => Promise<TutorTurnResult>;
};

async function readBody(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('No body');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error('Request too large');
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

/** HTTP boundary shared by the real route and isolated handler tests. */
export async function handleTutorPost(request: Request, deps: TutorHttpDeps): Promise<Response> {
  let headers = new Headers();
  const reply = (result: TutorTurnResult) => {
    headers.set('Cache-Control', 'no-store');
    return Response.json(result, { status: HTTP_STATUS[result.status], headers });
  };

  let userId: string | null;
  try {
    const auth = await deps.authenticate();
    userId = auth.userId;
    if (auth.headers) headers = auth.headers;
    if (!userId) return reply({ status: 'sign_in_required' });
    if (!deps.configured()) return reply({ status: 'tutor_unavailable' });
  } catch {
    return reply({ status: 'tutor_unavailable' });
  }

  let body: unknown;
  try {
    body = await readBody(request);
  } catch {
    return reply({ status: 'invalid_request', message: 'Send a shorter JSON question.' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return reply({ status: 'invalid_request', message: 'Send a JSON question.' });
  }
  const input = body as { lessonId?: unknown; question?: unknown; widgetInputs?: unknown; history?: unknown };
  if (typeof input.lessonId !== 'string' || typeof input.question !== 'string' ||
      Object.keys(input).some((key) => !['lessonId', 'question', 'widgetInputs', 'history'].includes(key))) {
    return reply({ status: 'invalid_request', message: 'Send a JSON question.' });
  }
  try {
    return reply(await deps.run(userId, {
      lessonId: input.lessonId, question: input.question, widgetInputs: input.widgetInputs, history: input.history,
    }));
  } catch {
    return reply({ status: 'tutor_unavailable' });
  }
}
