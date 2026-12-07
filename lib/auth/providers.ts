// The social sign-in methods Diversified can offer, in the order the sign-in
// panel shows them. Client-safe: labels and ids only, no secrets.

export const SOCIAL_PROVIDERS = ["google", "apple", "microsoft", "github"] as const;

export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];

/** A way to sign in: a social provider or the emailed 6-digit code. */
export type SignInMethod = SocialProvider | "email";

type ProviderEntry = Readonly<{
  label: string;
  /** The WorkOS `provider` value for an authorization URL. */
  workosId: "GoogleOAuth" | "AppleOAuth" | "MicrosoftOAuth" | "GitHubOAuth";
  /** The provider supports `prompt=select_account`, so a shared device can switch accounts. */
  selectAccount: boolean;
}>;

export const PROVIDERS: Readonly<Record<SocialProvider, ProviderEntry>> = {
  google: { label: "Google", workosId: "GoogleOAuth", selectAccount: true },
  apple: { label: "Apple", workosId: "AppleOAuth", selectAccount: false },
  microsoft: { label: "Microsoft", workosId: "MicrosoftOAuth", selectAccount: true },
  github: { label: "GitHub", workosId: "GitHubOAuth", selectAccount: false },
};

export function isSocialProvider(value: unknown): value is SocialProvider {
  return typeof value === "string" && (SOCIAL_PROVIDERS as readonly string[]).includes(value);
}

export function isSignInMethod(value: unknown): value is SignInMethod {
  return value === "email" || isSocialProvider(value);
}

export function methodLabel(method: SignInMethod): string {
  return method === "email" ? "email" : PROVIDERS[method].label;
}

/**
 * Provider query parameters for an authorization URL. After someone signs out,
 * Google and Microsoft show their account chooser instead of silently signing
 * the same account back in.
 */
export function providerQueryParams(provider: SocialProvider, afterSignOut: boolean): Record<string, string> | undefined {
  return afterSignOut && PROVIDERS[provider].selectAccount ? { prompt: "select_account" } : undefined;
}

/**
 * Parses `AUTH_SOCIAL_PROVIDERS` (for example `google,apple`). Unknown names
 * are dropped and the panel order is fixed, whatever order the value lists.
 */
export function parseSocialProviders(value: string | undefined): readonly SocialProvider[] {
  const named = new Set((value ?? "").split(",").map((name) => name.trim().toLowerCase()));
  return SOCIAL_PROVIDERS.filter((provider) => named.has(provider));
}
