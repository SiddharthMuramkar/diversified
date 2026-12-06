export default function LessonMinutes({ minutes }: { minutes?: number }) {
  if (minutes === undefined) return null;
  return <time className="lesson-minutes" dateTime={`PT${minutes}M`}>{minutes} min</time>;
}
