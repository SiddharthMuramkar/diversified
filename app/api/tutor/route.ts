import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { getActiveRevision, reserveQuota, retrievePassages, tutorDatabaseConfigured } from "@/lib/tutor/db";
import { handleTutorPost } from "@/lib/tutor/http";
import { embedText, generateAnswer, tutorProviderConfigured } from "@/lib/tutor/provider";
import { runTutorTurn } from "@/lib/tutor/tutor-turn";
import { workosCallback } from "@/lib/workos-tutor-config";

export async function POST(request: NextRequest) {
  return handleTutorPost(request, {
    authenticate: async () => {
      const callback = workosCallback(request.headers.get("host"));
      if (!callback) return { userId: null };
      // Verify the AuthKit cookie directly. Browser content cannot supply an identity.
      const { authkit, partitionAuthkitHeaders } = await import("@workos-inc/authkit-nextjs");
      const { session, headers } = await authkit(request, { redirectUri: callback.href });
      const { responseHeaders } = partitionAuthkitHeaders(request, headers);
      return { userId: session.user?.id ?? null, headers: responseHeaders };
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
