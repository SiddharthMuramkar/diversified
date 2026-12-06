"use client";

import { usePathname } from "next/navigation";
import { signInHref, signUpHref } from "@/lib/return-path";

// Sign in and sign up for a visitor. Each link carries the page the visitor
// is on, so signing in brings them back to it. They are plain links: they
// lead to a route that redirects to the sign-in service, so they must load
// in full.
export default function SignInLinks() {
  const pathname = usePathname();
  return (
    <>
      <a className="button quiet" href={signInHref(pathname)}>Sign in</a>
      <a className="button" href={signUpHref(pathname)}>Sign up</a>
    </>
  );
}
