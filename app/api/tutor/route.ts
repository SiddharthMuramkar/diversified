import { authkit, partitionAuthkitHeaders } from "@workos-inc/authkit-nextjs";
import type { NextRequest } from "next/server";
import { workosCallback } from "@/lib/workos-tutor-config";

export async function POST(request: NextRequest) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const callback = workosCallback(request.headers.get("host"));
  if (!callback) return Response.json({ status: "sign_in_required" }, { status: 401, headers });

  // Verify the AuthKit cookie directly. Request bodies and headers cannot
  // supply a learner identity, and no Tutor work is enabled in this slice.
  const { session, headers: authHeaders } = await authkit(request, { redirectUri: callback.href });
  const { responseHeaders } = partitionAuthkitHeaders(request, authHeaders);
  responseHeaders.set("Cache-Control", "no-store");
  if (!session.user) {
    return Response.json({ status: "sign_in_required" }, { status: 401, headers: responseHeaders });
  }

  return Response.json({ status: "tutor_unavailable" }, { status: 503, headers: responseHeaders });
}
