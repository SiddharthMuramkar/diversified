"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { findKeyIdea, widgetInputsAt, type KeyIdea, type LessonDefinition } from "@/lib/lesson-engine";
import type { LessonWorkspaceProps } from "@/lib/lesson-workspaces";
import { reportProgressSaving } from "./_frame/progress-saving";
import { useEngineTutor } from "./engine-tutor";
import EngineWidgetView from "./engine-widgets";
import SplitWorkspace from "./split-workspace";
import { useEngineProgress } from "./use-engine-progress";

type Progress = ReturnType<typeof useEngineProgress>;
const statusText = {
  loading: "Loading your progress…",
  local: "Progress stays on this device",
  saved: "Progress saved",
  saving: "Saving progress…",
  error: "Progress could not be saved or loaded.",
  "checkpoint-error": "Your answer could not be saved. Try checking it again.",
  conflict: "A newer saved version is available from another tab or device.",
};

export default function EngineWorkspace({
  lesson, authenticated, authEnabled, signInPath, heading, topicLink, nextLessonHref,
}: LessonWorkspaceProps & { lesson: LessonDefinition }) {
  const state = useEngineProgress(lesson, authenticated);
  const { progress, status, ready, grading } = state;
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
  const canEdit = ready && !grading && status !== "conflict";
  const completionSaved = !idea && (status === "saved" || status === "local");
  const tutor = useEngineTutor({
    scope: `${lesson.id}:${lesson.version}:${currentIndex}`,
    available: canEdit,
    canAsk: authenticated || !authEnabled,
    signInPath,
    tutorScroll,
    questionContext: () => {
      const current = state.getSnapshot();
      if (current.currentIdeaId !== progress.currentIdeaId) return null;
      return {
        lessonId: lesson.id,
        version: lesson.version,
        ideaId: visibleWidget.id,
        widgetValues: widgetInputsAt(visibleWidget, current),
      };
    },
  });

  useEffect(() => {
    reportProgressSaving(status === "saving" || grading);
    return () => reportProgressSaving(false);
  }, [grading, status]);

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
      onTutorScroll={tutor.onTutorScroll}
      composer={tutor.composer}
      heading={(
        <>
          {heading}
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
        </>
      )}
      tutor={(
        <>
          <div className="lesson-content engine-tutor" aria-busy={status === "loading"}>
            <h2 ref={tutorHeading} tabIndex={-1}>{idea?.title ?? lesson.review.title}</h2>
            {(idea?.explanation ?? lesson.review.paragraphs).map((paragraph) =>
              <p className="lesson-copy" key={paragraph}>{paragraph}</p>
            )}
            {idea?.cast && !workspaceCast && <CastIntroduction cast={idea.cast} />}
            {idea && <Checkpoint key={idea.id} idea={idea} state={state} disabled={!canEdit} />}
            {completionSaved && nextLessonHref && <Link className="button" href={nextLessonHref}>Next Lesson</Link>}
            <p className="save-status" aria-live={status === "error" || status === "conflict" || status === "checkpoint-error" ? "polite" : "off"}>
              {statusText[status]}
            </p>
            {(status === "conflict" || status === "error") && (
              <button className="button" type="button" onClick={state.retry}>
                {status === "conflict" ? "Load saved progress" : authenticated ? "Retry sync" : "Save again"}
              </button>
            )}
          </div>
          {tutor.conversation}
        </>
      )}
    >
      <EngineWidgetView key={visibleWidget.id} topicLink={topicLink} widget={visibleWidget.widget}
        comparisonWidth={comparisonWidth} inputs={widgetInputsAt(visibleWidget, progress)} onChange={state.changeInputs} disabled={!idea || !canEdit}>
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
      if (typeof answer === "string" && typeof reason === "string") void state.submitCheckpoint(answer, reason);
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
      <p className="checkpoint-feedback" role="status">
        {attempts > 0 && <span key={attempts}>{checkpoint.hint}</span>}
      </p>
      <button className="button" type="submit" disabled={disabled}>
        {state.grading ? "Checking…" : "Check my answer"}
      </button>
    </form>
  );
}
