import { getSignInUrl } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { pilotLessonReturnPath } from "@/lib/pilot-lesson-path";
import { workosCallback } from "@/lib/workos-tutor-config";

export async function GET(request: NextRequest) {
  const returnTo = pilotLessonReturnPath(request.nextUrl.searchParams.get("returnTo"));
  const callback = workosCallback(request.headers.get("host"));
  if (!callback) redirect(returnTo);

  // AuthKit seals this path into its PKCE state and verifies it at callback.
  redirect(await getSignInUrl({ returnTo, redirectUri: callback.href }));
}
