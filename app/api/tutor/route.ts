import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { getActiveRevision, reserveQuota, retrievePassages, tutorDatabaseConfigured } from "@/lib/tutor/db";
import { handleTutorPost } from "@/lib/tutor/http";
import { embedText, generateAnswer, tutorProviderConfigured } from "@/lib/tutor/provider";
import { runTutorTurn } from "@/lib/tutor/tutor-turn";
import { authForHost } from "@/lib/auth/config";

export async function POST(request: NextRequest) {
  return handleTutorPost(request, {
    authenticate: async () => {
      if (!authForHost(request.headers.get("host"))) return { userId: null };
      // Verify the AuthKit cookie directly. Browser content cannot supply an
      // identity. Loaded on demand: the SDK is server-only.
      const { requestUserId } = await import("@/lib/auth/workos");
      return requestUserId(request);
    },
    configured: () => tutorDatabaseConfigured() && tutorProviderConfigured(),
    run: (userId, input) => runTutorTurn(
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
      input,
    ),
  });
}
