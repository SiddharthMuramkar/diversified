CREATE TABLE IF NOT EXISTS engine_lesson_progress (
    user_id text NOT NULL,
    lesson_id text NOT NULL,
    lesson_version integer NOT NULL,
    revision integer NOT NULL CHECK (revision > 0),
    current_idea_id text,
    ideas jsonb NOT NULL CHECK (jsonb_typeof(ideas) = 'object'),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, lesson_id, lesson_version),
    FOREIGN KEY (lesson_id, lesson_version) REFERENCES lesson_versions (lesson_id, version)
);
