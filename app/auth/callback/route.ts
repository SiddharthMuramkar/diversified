import { handleAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { DEFAULT_PILOT_LESSON_PATH } from "@/lib/pilot-lesson-path";
import { workosCallback } from "@/lib/workos-tutor-config";

export function GET(request: NextRequest) {
  const callback = workosCallback(request.headers.get("host"));
  if (!callback) redirect(DEFAULT_PILOT_LESSON_PATH);

  return handleAuth({ baseURL: callback.origin, returnPathname: DEFAULT_PILOT_LESSON_PATH })(request);
}
