export type TutorSignInEntry = Readonly<{
  origin: string;
  pilotLessonPaths: readonly [string, ...string[]];
}>;

export function tutorSignInHref({ origin, pilotLessonPaths }: TutorSignInEntry, pathname: string | null): string {
  const returnTo = pilotLessonPaths.find((path) => path === pathname) ?? pilotLessonPaths[0];
  const signIn = new URL("/auth/sign-in", origin);
  signIn.searchParams.set("returnTo", returnTo);
  return signIn.href;
}
