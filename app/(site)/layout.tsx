import type { ReactNode } from "react";
import SitePage from "../_frame/site-page";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SitePage>{children}</SitePage>;
}
