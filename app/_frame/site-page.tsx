import type { ReactNode } from "react";
import { MAIN_ID } from "./main-id";
import SiteFooter from "./site-footer";

export default function SitePage({ children, showFooter = true }: { children: ReactNode; showFooter?: boolean }) {
  return (
    <>
      {/* tabIndex lets the skip link move keyboard focus here. */}
      <main id={MAIN_ID} tabIndex={-1}>{children}</main>
      {showFooter && <SiteFooter />}
    </>
  );
}
