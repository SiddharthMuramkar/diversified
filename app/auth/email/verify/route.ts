import type { NextRequest } from "next/server";
import { authHandlers } from "@/lib/auth/workos";

export function POST(request: NextRequest) {
  return authHandlers.emailVerify(request);
}
