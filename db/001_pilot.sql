CREATE TABLE IF NOT EXISTS lesson_versions (
    lesson_id text NOT NULL,
    version integer NOT NULL CHECK (version > 0),
    content jsonb NOT NULL,
    PRIMARY KEY (lesson_id, version)
);

CREATE TABLE IF NOT EXISTS lesson_progress (
    user_id text NOT NULL,
    lesson_id text NOT NULL,
    lesson_version integer NOT NULL,
    step text NOT NULL CHECK (step IN ('objective', 'worked-example', 'experiment', 'checkpoint', 'review')),
    rate_bps integer NOT NULL CHECK (rate_bps BETWEEN 0 AND 4000 AND rate_bps % 25 = 0),
    revision integer NOT NULL CHECK (revision > 0),
    completed boolean NOT NULL DEFAULT false,
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    hint text,
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (step != 'review' OR completed),
    PRIMARY KEY (user_id, lesson_id, lesson_version),
    FOREIGN KEY (lesson_id, lesson_version) REFERENCES lesson_versions (lesson_id, version)
);

CREATE TABLE IF NOT EXISTS tutor_turns (
    user_id text NOT NULL,
    question_id uuid NOT NULL,
    usage_day date NOT NULL,
    PRIMARY KEY (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS tutor_turns_day ON tutor_turns (usage_day, user_id);

CREATE OR REPLACE FUNCTION reserve_tutor_turn(p_user_id text, p_question_id uuid)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE
    today date := (statement_timestamp() AT TIME ZONE 'UTC')::date;
    app_turns integer;
    user_turns integer;
BEGIN
    -- Serialize checks and reservations for this UTC day across all instances.
    PERFORM pg_advisory_xact_lock(184196, today - DATE '2000-01-01');

    IF EXISTS (SELECT 1 FROM tutor_turns WHERE user_id = p_user_id AND question_id = p_question_id) THEN
        RETURN 'duplicate';
    END IF;

    SELECT count(*), count(*) FILTER (WHERE user_id = p_user_id)
        INTO app_turns, user_turns FROM tutor_turns WHERE usage_day = today;

    IF user_turns >= 10 OR app_turns >= 200 THEN
        RETURN 'limited';
    END IF;

    INSERT INTO tutor_turns (user_id, question_id, usage_day)
        VALUES (p_user_id, p_question_id, today)
        ON CONFLICT (user_id, question_id) DO NOTHING;
    IF NOT FOUND THEN
        RETURN 'duplicate';
    END IF;

    RETURN 'allowed';
END;
$$;

REVOKE EXECUTE ON FUNCTION reserve_tutor_turn(text, uuid) FROM PUBLIC;
