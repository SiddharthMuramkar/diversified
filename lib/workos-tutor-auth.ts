import { withAuth } from "@workos-inc/authkit-nextjs";
import { headers } from "next/headers";
import { workosCallback } from "./workos-tutor-config";

export async function tutorAuthState(): Promise<"unavailable" | "signed-out" | "signed-in"> {
  if (!workosCallback((await headers()).get("host"))) return "unavailable";
  const { user } = await withAuth();
  return user ? "signed-in" : "signed-out";
}
