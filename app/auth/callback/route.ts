import { handleAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { FIRST_PILOT_LESSON } from "@/lib/pilot-lesson-path";
import { workosCallback } from "@/lib/workos-tutor-config";

export function GET(request: NextRequest) {
  const callback = workosCallback(request.headers.get("host"));
  if (!callback) redirect(FIRST_PILOT_LESSON);

  return handleAuth({ baseURL: callback.origin, returnPathname: FIRST_PILOT_LESSON })(request);
}
