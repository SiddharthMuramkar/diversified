import { z } from 'zod';
import { listTopics } from '@/lib/catalogue';
import { LESSON_VERSION, lessonSteps, rateSchema } from '@/lib/lesson';
import { canOpenLessonWorkspace } from '@/lib/lesson-workspaces';
import { getViewer, isLocalLesson } from '@/lib/server/auth';
import { engineTutorRequestSchema, prepareEngineTutorQuestion } from '@/lib/server/engine-tutor';
import { json, readJson } from '@/lib/server/json';
import { reserveTutorTurn } from '@/lib/server/store';
import { streamTutorReply } from '@/lib/server/tutor';
import { MAX_TUTOR_QUESTION_LENGTH } from '@/lib/tutor-protocol';

export const runtime = 'nodejs';

const presentValueRequestSchema = z.strictObject({
  questionId: z.uuid(),
  lessonVersion: z.literal(LESSON_VERSION),
  step: z.enum(lessonSteps),
  rateBps: rateSchema,
  question: z.string().trim().min(1).max(MAX_TUTOR_QUESTION_LENGTH),
});
const tutorRequestSchema = z.union([presentValueRequestSchema, engineTutorRequestSchema]);

export async function POST(request: Request) {
  const input = await readJson(request, tutorRequestSchema);
  if (!input) return json({ error: 'Send a valid Lesson question.' }, 400);

  const question = 'lessonId' in input ? prepareEngineTutorQuestion(input) : input;
  if (!question) return json({ error: 'Send a valid Lesson question.' }, 400);

  if ('lessonId' in question) {
    const entry = listTopics().flatMap(({ lessons }) => lessons).find(({ id }) => id === question.lessonId);
    if (!entry || !canOpenLessonWorkspace(entry)) return json({ error: 'Lesson workspace unavailable.' }, 404);
  }

  if (isLocalLesson()) return streamTutorReply(question, request.signal, null);

  let reservation: Awaited<ReturnType<typeof reserveTutorTurn>>;
  try {
    const viewer = await getViewer();
    if (!viewer) return json({ error: 'Sign in to ask the Tutor.' }, 401);
    request.signal.throwIfAborted();
    reservation = await reserveTutorTurn({ userId: viewer.id, questionId: question.questionId });
  } catch {
    return json({ error: 'The Tutor is temporarily unavailable. You can continue the Lesson.' }, 503);
  }

  if (reservation === 'duplicate') return json({ error: 'This question was already submitted.' }, 409);
  if (reservation === 'limited') return json({ error: 'You’ve used today’s Tutor turns. You can continue the Lesson.' }, 429);

  return streamTutorReply(question, request.signal);
}
