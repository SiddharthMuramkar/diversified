import { randomUUID } from "node:crypto";
import { authkit, partitionAuthkitHeaders } from "@workos-inc/authkit-nextjs";
import type { NextRequest } from "next/server";
import { getActiveRevision, reserveQuota, retrievePassages, tutorDatabaseConfigured } from "@/lib/tutor/db";
import { embedText, generateAnswer, tutorProviderConfigured } from "@/lib/tutor/provider";
import { runTutorTurn, type TutorTurnResult } from "@/lib/tutor/tutor-turn";
import { workosCallback } from "@/lib/workos-tutor-config";

const HTTP_STATUS: Record<TutorTurnResult["status"], number> = {
  sign_in_required: 401,
  invalid_request: 400,
  unsupported_lesson: 400,
  tutor_unavailable: 503,
  quota_exhausted: 429,
  retrieval_unavailable: 503,
  no_evidence: 200,
  incomplete_response: 502,
  citation_invalid: 502,
  completed: 200,
};

export async function POST(request: NextRequest) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const callback = workosCallback(request.headers.get("host"));
  if (!callback) return Response.json({ status: "sign_in_required" }, { status: 401, headers });

  // Verify the AuthKit cookie directly. Request bodies and headers cannot
  // supply a learner identity, and identity gates all search and paid work.
  const { session, headers: authHeaders } = await authkit(request, { redirectUri: callback.href });
  const { responseHeaders } = partitionAuthkitHeaders(request, authHeaders);
  responseHeaders.set("Cache-Control", "no-store");
  if (!session.user) {
    return Response.json({ status: "sign_in_required" }, { status: 401, headers: responseHeaders });
  }

  if (!tutorDatabaseConfigured() || !tutorProviderConfigured()) {
    return Response.json({ status: "tutor_unavailable" }, { status: 503, headers: responseHeaders });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ status: "invalid_request", message: "Send a JSON question." }, { status: 400, headers: responseHeaders });
  }
  const input = body as { lessonId?: unknown; question?: unknown; widgetInputs?: unknown };
  if (typeof input.lessonId !== "string" || typeof input.question !== "string") {
    return Response.json({ status: "invalid_request", message: "Send a JSON question." }, { status: 400, headers: responseHeaders });
  }

  const userId = session.user.id;
  const result = await runTutorTurn(
    {
      getUserId: async () => userId,
      reserveQuota,
      getActiveRevision,
      embedQuery: embedText,
      retrieve: retrievePassages,
      generate: generateAnswer,
      newTurnId: randomUUID,
      // Redacted evidence only: ids, revision, provider id/status, model, effort.
      logEvidence: (evidence) => console.info(JSON.stringify({ event: "tutor_turn", ...evidence })),
    },
    { lessonId: input.lessonId, question: input.question, widgetInputs: input.widgetInputs },
  );

  return Response.json(result, { status: HTTP_STATUS[result.status], headers: responseHeaders });
}
