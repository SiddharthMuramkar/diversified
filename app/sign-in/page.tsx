import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import SignInPanel, { type SignInPanelProps } from "@/app/_auth/sign-in-panel";
import styles from "@/app/_auth/sign-in.module.css";
import SitePage from "@/app/_frame/site-page";
import { authForHost, configuredAuth } from "@/lib/auth/config";
import { isAuthFailure } from "@/lib/auth/failures";
import { safeReturnTo, signInHref } from "@/lib/auth/return-to";
import { FLOW_COOKIES, unsealFlow } from "@/lib/auth/sealed";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TITLE_ID = "sign-in-title";

function one(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

// The full-page sign-in: where the dialog's links lead without JavaScript,
// where a provider's cancel or error lands, and WorkOS's "Initiate login" URL.
// It reads the sealed flow cookies, so a code step survives a reload.
export default async function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const returnTo = safeReturnTo(one(params.returnTo));
  const config = authForHost((await headers()).get("host"));

  if (!config) {
    // An alias of the site: sign-in lives on the canonical origin only.
    const canonical = configuredAuth();
    if (canonical) redirect(new URL(signInHref(returnTo), canonical.callback.origin).toString());
    return (
      <SitePage showFooter={false}>
        <div className={styles.page}>
          <div className={styles.unavailable}>
            <h1 id={TITLE_ID} className={styles.title}>Sign-in isn’t available here</h1>
            <p className={styles.lede}>Every Lesson, Widget and Final assessment works without an account.</p>
            <p><Link className="button" href={returnTo}>Back to where you were</Link></p>
          </div>
        </div>
      </SitePage>
    );
  }

  const jar = await cookies();
  const password = process.env.WORKOS_COOKIE_PASSWORD ?? "";
  const requested = one(params.step);
  const error = one(params.error);
  const props: SignInPanelProps = {
    mode: "page",
    titleId: TITLE_ID,
    providers: config.providers,
    returnTo,
    notice: one(params.notice) === "cancelled" ? "cancelled" : null,
    initialError: isAuthFailure(error) ? error : null,
  };

  let panel = props;
  if (requested === "code") {
    const flow = await unsealFlow("email", jar.get(FLOW_COOKIES.email.name)?.value, password);
    panel = flow
      ? { ...props, initialStep: "code", initialEmail: flow.email }
      : { ...props, initialError: props.initialError ?? "expired" };
  } else if (requested === "verify-email") {
    const flow = await unsealFlow("pending", jar.get(FLOW_COOKIES.pending.name)?.value, password);
    panel = flow
      ? { ...props, initialStep: "verify-email", initialEmail: flow.email, pendingProvider: flow.provider }
      : { ...props, initialError: props.initialError ?? "expired" };
  }

  return (
    <SitePage showFooter={false}>
      <div className={styles.page}>
        <SignInPanel {...panel} />
      </div>
    </SitePage>
  );
}
