import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";

const container = document.getElementById("root")!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Built pages arrive prerendered (see scripts/generate-static-pages.mjs): hydrate,
// so React adopts the HTML already on screen instead of redrawing it. The dev
// server's page is an empty shell, so there it simply renders.
if (container.hasChildNodes()) hydrateRoot(container, app);
else createRoot(container).render(app);
