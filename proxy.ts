import { authkitProxy } from "@workos-inc/authkit-nextjs";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { workosCallback } from "@/lib/workos-tutor-config";

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const callback = workosCallback(request.headers.get("host"));
  if (!callback) return NextResponse.next();

  // Populate server auth for the Tutor panel without gating Lesson access.
  return authkitProxy({ redirectUri: callback.href })(request, event);
}

// Next requires static matcher values. These are the same two paths as the
// Tutor return allowlist; no other pages participate in WorkOS auth.
export const config = {
  matcher: ["/topics/numbers-and-stats/company-accounts", "/topics/numbers-and-stats/when-a-sale-counts"],
};
