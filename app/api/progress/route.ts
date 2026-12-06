import { z } from 'zod';
import { lessonSteps, rateSchema, revisionSchema } from '@/lib/lesson';
import { getViewer } from '@/lib/server/auth';
import { json, readJson } from '@/lib/server/json';
import { getProgress, saveProgress } from '@/lib/server/store';

const writeSchema = z.strictObject({ revision: revisionSchema, step: z.enum(lessonSteps), rateBps: rateSchema });

export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return json({ error: 'Sign in to access saved progress.' }, 401);
  try {
    return json({ progress: await getProgress(viewer.id) });
  } catch {
    return json({ error: 'Saved progress is temporarily unavailable.' }, 503);
  }
}

export async function PUT(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return json({ error: 'Sign in to save progress.' }, 401);
  const update = await readJson(request, writeSchema);
  if (!update) return json({ error: 'Invalid Lesson progress.' }, 400);

  try {
    const progress = await saveProgress({ userId: viewer.id, ...update });
    if (progress) return json({ progress });
    return json({ progress: await getProgress(viewer.id), error: 'This Lesson has a newer saved state.' }, 409);
  } catch {
    return json({ error: 'Saved progress is temporarily unavailable.' }, 503);
  }
}
