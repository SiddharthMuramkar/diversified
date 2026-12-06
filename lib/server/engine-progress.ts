import { neon } from '@neondatabase/serverless';
import {
  applyEngineWrite, initialEngineProgress, parseEngineProgress,
  type EngineWrite, type LessonDefinition,
} from '../lesson-engine';

type Query = (statement: string, params: (string | number | null)[]) => Promise<readonly unknown[]>;

export function openEngineProgressStore() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');
  return createEngineProgressStore(neon(url).query);
}

export function createEngineProgressStore(query: Query) {
  async function read(userId: string, lesson: LessonDefinition) {
    const [row] = await query(`
      SELECT revision, current_idea_id AS "currentIdeaId", ideas FROM engine_lesson_progress
      WHERE user_id = $1 AND lesson_id = $2 AND lesson_version = $3
    `, [userId, lesson.id, lesson.version]);
    if (!row) return initialEngineProgress(lesson);

    const progress = parseEngineProgress(lesson, row);
    if (!progress) throw new Error('Invalid saved Lesson progress.');
    return progress;
  }

  async function write(userId: string, lesson: LessonDefinition, revision: number, command: EngineWrite) {
    const current = revision === 0 ? initialEngineProgress(lesson) : await read(userId, lesson);
    if (current.revision !== revision) return null;
    const next = applyEngineWrite(lesson, current, command);
    if (!next) return null;

    const values = [userId, lesson.id, lesson.version, next.currentIdeaId, JSON.stringify(next.ideas)];
    // The first valid write can also be a Checkpoint. Concurrent first writes
    // only insert once, and existing rows advance from the submitted revision.
    const [row] = revision === 0
      ? await query(`
          INSERT INTO engine_lesson_progress (user_id, lesson_id, lesson_version, current_idea_id, ideas, revision)
          VALUES ($1, $2, $3, $4, $5::jsonb, 1)
          ON CONFLICT DO NOTHING
          RETURNING revision
        `, values)
      : await query(`
          UPDATE engine_lesson_progress
          SET current_idea_id = $4, ideas = $5::jsonb, revision = revision + 1, updated_at = now()
          WHERE user_id = $1 AND lesson_id = $2 AND lesson_version = $3 AND revision = $6 AND current_idea_id = $7
          RETURNING revision
        `, [...values, revision, command.ideaId]);
    return row ? next : null;
  }

  return { read, write };
}
