import { lessonGuideParts } from "@/lib/lesson-guide";

// The two parts of the guide are the two panes of a Lesson, in the order they
// sit on a wide screen (`lib/lesson-guide.ts`).
const PANES = ["tutor", "workspace"] as const;

// "How a Lesson works", drawn as the Lesson workspace in miniature: one frame
// with the Tutor pane beside the Workspace pane. Each part's title is its
// pane's header and its sentence is the pane's content, so the picture and the
// words are the same thing. The landing page and the About page both show it.
export default function LessonGuideFrame() {
  return (
    <div className="lesson-guide">
      <ul className="lesson-guide-frame">
        {lessonGuideParts.map((part, index) => (
          <li key={part.title} className="lesson-guide-pane" data-pane={PANES[index]}>
            <h3 className="lesson-guide-pane-title">{part.title}</h3>
            <p>{part.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
