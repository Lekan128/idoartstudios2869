import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import "./print.css";
import InvoiceGate from "./InvoiceGate";

/* A separate page from the public site (see invoice/index.html), so none of this is
   sent to ordinary visitors and it isn't prerendered. */
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <InvoiceGate />
  </StrictMode>,
);
