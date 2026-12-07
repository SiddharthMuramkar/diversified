"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { findKeyIdea, widgetInputsAt, type KeyIdea, type LessonDefinition } from "@/lib/lesson-engine";
import type { LessonWorkspaceProps } from "@/lib/lesson-workspaces";
import EngineWidgetView from "./engine-widgets";
import SplitWorkspace from "./split-workspace";
import { useEngineProgress } from "./use-engine-progress";

type Progress = ReturnType<typeof useEngineProgress>;
const statusText = {
  loading: "Loading your progress…",
  local: "Progress stays on this device",
  "memory-only": "Progress won’t be saved after you leave this page.",
};

export default function EngineWorkspace({
  lesson, heading, topicLink, nextLessonHref, tutorAccess,
}: LessonWorkspaceProps & { lesson: LessonDefinition; tutorAccess?: ReactNode }) {
  const state = useEngineProgress(lesson);
  const { progress, status } = state;
  const ready = status !== "loading";
  const idea = findKeyIdea(lesson, progress.currentIdeaId);
  const visibleWidget = idea ?? lesson.ideas[lesson.ideas.length - 1];
  const comparisonId = useId();
  const [wideRequest, setWideRequest] = useState<{ ideaId: string; token: string } | null>(null);
  const nextWideRequest = useRef(0);
  const ratioComparison = visibleWidget.widget.kind === "ratio-builder"
    || visibleWidget.widget.kind === "capital-return"
    || visibleWidget.widget.kind === "carrying-debt"
    || visibleWidget.widget.kind === "misleading-numbers";
  const canWiden = ratioComparison || (
    visibleWidget.widget.kind === "cash-uses" && visibleWidget.widget.variant === "payout-capacity"
  );
  const wideToken = canWiden && wideRequest?.ideaId === visibleWidget.id ? wideRequest.token : null;
  const comparisonWidth = canWiden ? {
    id: comparisonId,
    expanded: wideToken !== null,
    onToggle: () => setWideRequest(wideToken ? null : {
      ideaId: visibleWidget.id, token: String(++nextWideRequest.current),
    }),
  } : undefined;
  const workspaceCast = visibleWidget.cast?.placement === "workspace" ? visibleWidget.cast : undefined;
  const currentIndex = idea ? lesson.ideas.indexOf(idea) : lesson.ideas.length;
  const tutorScroll = useRef<HTMLDivElement>(null);
  const tutorHeading = useRef<HTMLHeadingElement>(null);
  const previousIndex = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (previousIndex.current !== null && previousIndex.current !== currentIndex) {
      tutorHeading.current?.focus();
      tutorScroll.current?.scrollTo({ top: 0 });
    }
    previousIndex.current = currentIndex;
  }, [currentIndex, ready]);

  return (
    <SplitWorkspace
      wideToken={wideToken}
      workspaceResetKey={ratioComparison ? visibleWidget.id : undefined}
      wideWidgetId={comparisonWidth?.id}
      tutorScrollRef={tutorScroll}
      heading={heading}
      phases={(
        <ol className="phase-list engine-phase-list" aria-label="Lesson progress"
          style={{ "--engine-phases": lesson.ideas.length + 1 } as CSSProperties}>
          {[...lesson.ideas, { id: "review", label: "Review" }].map(({ id, label }, index) => (
            <li key={id}>
              <span className="phase-item" data-complete={index < currentIndex}
                data-current={index === currentIndex} aria-current={index === currentIndex ? "step" : undefined}>
                {label}
              </span>
            </li>
          ))}
        </ol>
      )}
      tutor={(
        <div className="lesson-content engine-tutor" aria-busy={!ready}>
          {tutorAccess}
          <h2 ref={tutorHeading} tabIndex={-1}>{idea?.title ?? lesson.review.title}</h2>
          {(idea?.explanation ?? lesson.review.paragraphs).map((paragraph) =>
            <p className="lesson-copy" key={paragraph}>{paragraph}</p>
          )}
          {idea?.cast && !workspaceCast && <CastIntroduction cast={idea.cast} />}
          {idea && <Checkpoint key={idea.id} idea={idea} state={state} disabled={!ready} />}
          {ready && !idea && nextLessonHref && <Link className="button primary" href={nextLessonHref}>Next Lesson</Link>}
          <p className="save-status" role="status">{statusText[status]}</p>
        </div>
      )}
    >
      <EngineWidgetView key={visibleWidget.id} topicLink={topicLink} widget={visibleWidget.widget}
        comparisonWidth={comparisonWidth} inputs={widgetInputsAt(visibleWidget, progress)} onChange={state.changeInputs} disabled={!idea || !ready}>
        {workspaceCast && <CastIntroduction cast={workspaceCast} />}
      </EngineWidgetView>
    </SplitWorkspace>
  );
}

function CastIntroduction({ cast }: { cast: NonNullable<KeyIdea["cast"]> }) {
  const id = useId();
  return (
    <section className="engine-cast" aria-labelledby={id}>
      <h3 id={id}>{cast.placement === "workspace" ? "The Cast" : "Meet the Cast"}</h3>
      <p className="lesson-copy">{cast.intro}</p>
      <ul>
        {cast.companies.map(({ name, role, figures, source }) => (
          <li key={name}>
            <a href={source}>{name}</a> · {role} {figures}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Checkpoint({ idea, state, disabled }: { idea: KeyIdea; state: Progress; disabled: boolean }) {
  const id = useId();
  const { checkpoint } = idea;
  const attempts = state.progress.ideas[idea.id]?.attempts ?? 0;
  return (
    <form className="checkpoint" aria-labelledby={id} onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const answer = form.get("answer");
      const reason = form.get("reason");
      if (typeof answer === "string" && typeof reason === "string") state.submitCheckpoint(idea.id, answer, reason);
    }}>
      <h3 id={id}>Checkpoint</h3>
      <p className="lesson-copy">{checkpoint.question}</p>
      <fieldset disabled={disabled}>
        <legend>Choose an answer</legend>
        {checkpoint.answers.map(({ id: choice, text }) => (
          <label className="answer-option" key={choice}>
            <input type="radio" name="answer" value={choice} required />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>
      <fieldset disabled={disabled}>
        <legend>Why?</legend>
        {checkpoint.reasons.map(({ id: choice, text }) => (
          <label className="answer-option" key={choice}>
            <input type="radio" name="reason" value={choice} required />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>
      <p className="checkpoint-feedback" data-tone={attempts > 0 ? "warn" : undefined} role="status">
        {attempts > 0 && (
          <>
            <span aria-hidden="true">!</span>
            <span key={attempts}>{checkpoint.hint}</span>
          </>
        )}
      </p>
      <button className="button primary" type="submit" disabled={disabled}>
        Check my answer
      </button>
    </form>
  );
}
