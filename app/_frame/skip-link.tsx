"use client";

import Link from "next/link";
import { MAIN_ID } from "./main-id";

// "Skip to content", the first thing Tab reaches on every page.
//
// It is a Next.js link, not a plain anchor: a plain anchor adds a history
// entry Next.js does not know, and the back button then changes the address
// without bringing the page back. A Next.js link does not move keyboard focus
// the way the browser's own jump does, so the click moves it to <main>.
export default function SkipLink() {
  return (
    <Link
      className="skip-link"
      href={`#${MAIN_ID}`}
      onClick={() => document.getElementById(MAIN_ID)?.focus({ preventScroll: true })}
    >
      Skip to content
    </Link>
  );
}
