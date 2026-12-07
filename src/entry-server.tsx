import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App.tsx";

/**
 * Build-time only: scripts/generate-static-pages.mjs calls this for every route and
 * writes the result into that route's HTML file, so crawlers that don't run JS (Bing,
 * WhatsApp/Facebook link previews) see the real page text, and Google gets it on the
 * first fetch instead of waiting for its render queue.
 */
export function render(url: string): string {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
}
