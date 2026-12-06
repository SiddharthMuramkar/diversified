import { z } from 'zod';
import { directionSchema, rateSchema, reasonSchema, revisionSchema } from '@/lib/lesson';
import { getViewer } from '@/lib/server/auth';
import { json, readJson } from '@/lib/server/json';
import { getProgress, submitCheckpoint } from '@/lib/server/store';

const checkpointSchema = z.strictObject({
  revision: revisionSchema,
  rateBps: rateSchema,
  direction: directionSchema,
  reason: reasonSchema,
});

export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return json({ error: 'Sign in to save your checkpoint.' }, 401);
  const answer = await readJson(request, checkpointSchema);
  if (!answer) return json({ error: 'Invalid checkpoint answer.' }, 400);

  try {
    const progress = await submitCheckpoint({ userId: viewer.id, ...answer });
    if (progress) return json({ progress });
    return json({ progress: await getProgress(viewer.id), error: 'Reload the saved checkpoint to continue.' }, 409);
  } catch {
    return json({ error: 'The checkpoint could not be saved. Try again.' }, 503);
  }
}
