import type { NextRequest } from "next/server";
import { authHandlers } from "@/lib/auth/workos";

// Pages are static; the browser asks here who is signed in.
export function GET(request: NextRequest) {
  return authHandlers.session(request);
}
