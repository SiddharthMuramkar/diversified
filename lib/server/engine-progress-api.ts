import { z } from 'zod';
import { listTopics } from '../catalogue';
import { findEngineLesson } from '../engine-lessons';
import { isValidEngineWrite } from '../lesson-engine';
import { canOpenLessonWorkspace } from '../lesson-workspaces';
import type { openEngineProgressStore } from './engine-progress';
import { json, readJson } from './json';

const writeSchema = z.strictObject({
  version: z.number().int().positive(),
  revision: z.number().int().min(0).max(2_147_483_646),
  ideaId: z.string(),
  inputs: z.record(z.string(), z.union([z.number(), z.string()])),
});
const checkpointSchema = writeSchema.extend({ answer: z.string(), reason: z.string() });

type RouteContext = { params: Promise<{ lessonId: string }> };
type Dependencies = {
  getViewer: () => Promise<{ id: string } | null>;
  openStore: typeof openEngineProgressStore;
};

export function createEngineProgressHandler({ getViewer, openStore }: Dependencies) {
  return async function handle(request: Request, { params }: RouteContext) {
    const viewer = await getViewer();
    if (!viewer) return json({ error: 'Sign in to access saved progress.' }, 401);

    const { lessonId } = await params;
    const lesson = findEngineLesson(lessonId);
    const entry = listTopics().flatMap(({ lessons }) => lessons).find(({ id }) => id === lessonId);
    if (!lesson || !entry || !canOpenLessonWorkspace(entry)) return json({ error: 'Lesson workspace unavailable.' }, 404);

    if (request.method === 'GET' || request.method === 'HEAD') {
      try {
        return json({ progress: await openStore().read(viewer.id, lesson) });
      } catch {
        return json({ error: 'Saved progress is temporarily unavailable.' }, 503);
      }
    }

    const checkpoint = request.method === 'POST';
    const payload = await readJson(request, checkpoint ? checkpointSchema : writeSchema);
    if (!payload || payload.version !== lesson.version || !isValidEngineWrite(lesson, payload)) {
      return json({ error: 'Invalid Lesson progress.' }, 400);
    }

    try {
      const store = openStore();
      const progress = await store.write(viewer.id, lesson, payload.revision, payload);
      if (progress) return json({ progress });
      return json({
        progress: await store.read(viewer.id, lesson),
        error: 'This Lesson has a newer saved state.',
      }, 409);
    } catch {
      return json({
        error: checkpoint ? 'The Checkpoint could not be saved. Try again.' : 'Saved progress is temporarily unavailable.',
      }, 503);
    }
  };
}
