import type { LessonStatus } from "@/lib/catalogue";

// A Lesson status, shown as its exact word: "Available" or "In progress".
export default function LessonStatusTag({ status }: { status: LessonStatus }) {
  return <span className="status-tag" data-status={status}>{status}</span>;
}
