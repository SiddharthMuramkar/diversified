// Offline review uses the same prototype component; no server, no simulated API requests.
import { createRoot } from "react-dom/client";
import WorkspacePrototype, { isVariant } from "./workspace";

const query = new URLSearchParams(window.location.search);
const lesson = query.get("lesson") === "when-a-sale-counts" ? "when-a-sale-counts" : "company-accounts";
const requestedVariant = query.get("variant");
const variant = isVariant(requestedVariant) ? requestedVariant : "A";
const theme = query.get("theme");
const width = query.get("width");

createRoot(document.getElementById("prototype-root")!).render(<>
  <a className="skip-link" href="#main-content">Skip to content</a>
  <WorkspacePrototype lesson={lesson} initialVariant={variant} initialTheme={theme === "light" ? "light" : "dark"} standalone
    initialWidth={width === "narrow" ? "narrow" : "auto"}
    breadcrumbs={<nav aria-label="Breadcrumb" className="breadcrumbs">Topics / Numbers and stats</nav>} />
</>);
