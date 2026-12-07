import type { NextRequest } from "next/server";
import { authHandlers } from "@/lib/auth/workos";

// A form POST, so link prefetchers and crawlers can never start a sign-in.
export function POST(request: NextRequest) {
  return authHandlers.socialStart(request);
}
