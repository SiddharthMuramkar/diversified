// Offline review uses the same prototype component; no server, no simulated API requests.
import { createRoot } from "react-dom/client";
import BrandMark from "../../../../_frame/brand-mark";
import WorkspacePrototype, { isVariant } from "./workspace";

const query = new URLSearchParams(window.location.search);
const lesson = query.get("lesson") === "when-a-sale-counts" ? "when-a-sale-counts" : "company-accounts";
const requestedVariant = query.get("variant");
const variant = isVariant(requestedVariant) ? requestedVariant : "A";

function setTheme() {
  const current = document.documentElement.dataset.theme;
  const next = current === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  const url = new URL(window.location.href);
  url.searchParams.set("theme", next);
  window.history.replaceState(null, "", url);
}
if (query.get("theme") === "light") document.documentElement.dataset.theme = "light";
document.title = "Lesson workspace prototype · Diversify";

createRoot(document.getElementById("prototype-root")!).render(<>
  <a className="skip-link" href="#main-content">Skip to content</a>
  <header className="site-header">
    <div className="page-shell site-bar pw-offline-bar">
      <div className="brand"><BrandMark /><span className="brand-wordmark">Diversify</span></div>
      <button className="button quiet" type="button" onClick={setTheme}>Toggle theme</button>
    </div>
  </header>
  <main id="main-content" tabIndex={-1}>
    <div className="page-shell pw-shell">
      <WorkspacePrototype lesson={lesson} initialVariant={variant} standalone
        breadcrumbs={<nav aria-label="Breadcrumb" className="breadcrumbs">Topics / Numbers and stats</nav>} />
    </div>
  </main>
</>);
