"use server";

import { signOut } from "@workos-inc/authkit-nextjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { pilotLessonReturnPath } from "@/lib/pilot-lesson-path";
import { workosCallback } from "@/lib/workos-tutor-config";

export async function signOutOfTutor(formData: FormData) {
  const returnTo = pilotLessonReturnPath(formData.get("returnTo"));
  const callback = workosCallback((await headers()).get("host"));
  if (!callback) redirect(returnTo);

  // A Server Action converts the form POST into a 303 to WorkOS or the Lesson.
  await signOut({ returnTo: new URL(returnTo, callback.origin).href });
}
