import type { NextRequest } from "next/server";
import { authHandlers } from "@/lib/auth/workos";

// Older links and the WorkOS dashboard's "initiate login" URI land on /sign-in.
export function GET(request: NextRequest) {
  return authHandlers.legacySignIn(request);
}
