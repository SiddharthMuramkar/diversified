import { neon } from '@neondatabase/serverless';
import {
  LESSON_ID, LESSON_VERSION, gradeCheckpoint, initialProgress,
  type CheckpointDirection, type CheckpointReason, type LessonStep, type Progress,
} from '@/lib/lesson';

function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');
  return neon(url);
}

const columns = 'step, rate_bps AS "rateBps", revision, completed, attempts, hint';
const lessonKey = (userId: string) => [userId, LESSON_ID, LESSON_VERSION];
const stepOrder = "ARRAY['objective', 'worked-example', 'experiment', 'checkpoint', 'review']";

export async function getProgress(userId: string): Promise<Progress> {
  const [row] = await database().query(
    'SELECT ' + columns + ' FROM lesson_progress WHERE user_id = $1 AND lesson_id = $2 AND lesson_version = $3',
    lessonKey(userId),
  );
  return row ? row as Progress : initialProgress;
}

type ProgressWrite = { userId: string; revision: number; rateBps: number };

export async function saveProgress({ userId, revision, step, rateBps }: ProgressWrite & { step: LessonStep }) {
  const sql = database();
  const params = [...lessonKey(userId), step, rateBps, revision];
  if (revision === 0) {
    if (step !== 'objective' && step !== 'worked-example') return null;
    const [row] = await sql.query(`
      INSERT INTO lesson_progress (user_id, lesson_id, lesson_version, step, rate_bps, revision)
      VALUES ($1, $2, $3, $4, $5, 1)
      ON CONFLICT DO NOTHING RETURNING ` + columns, params.slice(0, 5));
    return row as Progress | undefined ?? null;
  }

  const [row] = await sql.query(`
    UPDATE lesson_progress SET step = $4, rate_bps = $5, revision = revision + 1, updated_at = now()
    WHERE user_id = $1 AND lesson_id = $2 AND lesson_version = $3 AND revision = $6
      AND ($4 = step OR (
        $4 != 'review' AND array_position(${stepOrder}, $4) = array_position(${stepOrder}, step) + 1
      ))
    RETURNING ` + columns, params);
  return row as Progress | undefined ?? null;
}

export async function submitCheckpoint({
  userId, revision, rateBps, direction, reason,
}: ProgressWrite & { direction: CheckpointDirection; reason: CheckpointReason }) {
  const { passed, hint } = gradeCheckpoint(direction, reason);
  const [row] = await database().query(`
    UPDATE lesson_progress
    SET rate_bps = $5, completed = completed OR $6, hint = $7,
      step = CASE WHEN $6 THEN 'review' ELSE 'checkpoint' END,
      attempts = attempts + 1, revision = revision + 1, updated_at = now()
    WHERE user_id = $1 AND lesson_id = $2 AND lesson_version = $3 AND revision = $4 AND step = 'checkpoint'
    RETURNING ` + columns, [...lessonKey(userId), revision, rateBps, passed, hint]);
  return row as Progress | undefined ?? null;
}

export async function reserveTutorTurn({ userId, questionId }: { userId: string; questionId: string }) {
  const [row] = await database().query(
    'SELECT reserve_tutor_turn($1, $2::uuid) AS result',
    [userId, questionId],
  );
  const result = row?.result;
  if (result === 'allowed' || result === 'duplicate' || result === 'limited') return result;
  throw new Error('Tutor quota reservation did not return a result');
}
