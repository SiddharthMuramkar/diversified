"use client";

import { usePathname } from "next/navigation";
import { tutorSignInHref, type TutorSignInEntry } from "@/lib/tutor-sign-in-link";

export default function TutorSignInLink({
  entry,
  className,
  onClick,
}: {
  entry: TutorSignInEntry;
  className: string;
  onClick?: () => void;
}) {
  const pathname = usePathname();

  // A real navigation starts AuthKit only after the learner chooses to sign in.
  return <a className={className} href={tutorSignInHref(entry, pathname)} onClick={onClick}>Sign in to the Tutor</a>;
}
