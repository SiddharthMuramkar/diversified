import type { NextRequest } from "next/server";
import { authHandlers } from "@/lib/auth/workos";

// Providers return here through WorkOS. Every outcome is a redirect: a
// finished sign-in goes back to the page, anything else to /sign-in.
export function GET(request: NextRequest) {
  return authHandlers.callback(request);
}
