import { lessonGuideParts } from "@/lib/lesson-guide";

// The two parts of the guide are the two panes of a Lesson, in the order they
// sit on a wide screen (`lib/lesson-guide.ts`).
const PANES = [
  { id: "tutor", tag: "Explanation" },
  { id: "workspace", tag: "Interactive" },
] as const;

function GuidePaneIcon({ pane }: { pane: "tutor" | "workspace" }) {
  return pane === "tutor" ? (
    <svg className="lesson-guide-pane-icon" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M2.5 3.5h4.2a1.8 1.8 0 0 1 1.3.5v8.8a1.6 1.6 0 0 0-1.3-.5H2.5z" />
      <path d="M13.5 3.5H9.3A1.8 1.8 0 0 0 8 4v8.8a1.6 1.6 0 0 1 1.3-.5h4.2z" />
    </svg>
  ) : (
    <svg className="lesson-guide-pane-icon" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 12.5V8.5M8 12.5V4M13 12.5V6.5" />
    </svg>
  );
}

// "How a Lesson works", drawn as the Lesson workspace in miniature: one frame
// with the Tutor pane beside the Workspace pane. Each part's title is its
// pane's header and its sentence is the pane's content, so the picture and the
// words are the same thing. The landing page and the About page both show it.
export default function LessonGuideFrame() {
  return (
    <div className="lesson-guide">
      <ul className="lesson-guide-frame">
        {lessonGuideParts.map((part, index) => {
          const pane = PANES[index];
          return (
            <li key={part.title} className="lesson-guide-pane" data-pane={pane.id}>
              <h3 className="lesson-guide-pane-title">
                <span className="lesson-guide-pane-head">
                  <GuidePaneIcon pane={pane.id} />
                  <span>{part.title}</span>
                </span>
                <span className="lesson-guide-pane-tag">{pane.tag}</span>
              </h3>
              <p>{part.text}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
