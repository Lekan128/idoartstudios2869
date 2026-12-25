import { useCallback, useEffect, useState } from "react";
import type { InvoiceLibrary } from "../lib/invoice";
import siteData from "../data/site.json";
import { ApiError, errorText, identityReady, loadLibrary } from "./api";
import InvoiceEditor from "./InvoiceEditor";
import { primaryButton, quietButton } from "./ui";

type State =
  | { name: "checking" }
  | { name: "signed-out" }
  | { name: "refused" | "failed"; message: string }
  | { name: "ready"; library: InvoiceLibrary };

/**
 * Shows the invoice editor only once the server has accepted this account. The check
 * that matters is in netlify/functions/invoices.mts; this just reflects its answer.
 */
export default function InvoiceGate() {
  const [state, setState] = useState<State>(() =>
    window.netlifyIdentity
      ? { name: "checking" }
      : { name: "failed", message: "The login couldn't load. Check your internet and reload the page." },
  );

  const check = useCallback(async () => {
    // An open editor stays up while logging back in, so unsaved work isn't lost.
    setState((prev) => (prev.name === "ready" ? prev : { name: "checking" }));
    try {
      setState({ name: "ready", library: await loadLibrary() });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      if (status === 401) setState({ name: "signed-out" });
      else setState({ name: status === 403 ? "refused" : "failed", message: errorText(error) });
    }
  }, []);

  useEffect(() => {
    const identity = window.netlifyIdentity;
    if (!identity) return;
    void identityReady.then((user) => (user ? void check() : setState({ name: "signed-out" })));
    identity.on("login", () => {
      identity.close();
      void check();
    });
    identity.on("logout", () => setState({ name: "signed-out" }));
  }, [check]);

  if (state.name === "ready") return <InvoiceEditor library={state.library} />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-pink-50 px-4 text-neutral-900">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-pink-100">
        <img src={siteData.logo} alt={siteData.brandName} className="mx-auto h-24 w-auto" />
        <h1 className="mt-6 text-2xl font-extrabold">Invoices</h1>
        <div role="status" className="mt-2 text-neutral-600">
          {state.name === "checking" && <p>Checking your login…</p>}
          {state.name === "signed-out" && <p>Log in to create and view invoices.</p>}
          {(state.name === "refused" || state.name === "failed") && <p>{state.message}</p>}
        </div>
        <div className="mt-6 flex flex-col items-center gap-3">
          {state.name === "signed-out" && (
            <button type="button" className={primaryButton} onClick={() => window.netlifyIdentity?.open("login")}>
              Log in
            </button>
          )}
          {state.name === "failed" && (
            <button type="button" className={primaryButton} onClick={() => window.location.reload()}>
              Try again
            </button>
          )}
          {state.name === "refused" && (
            <button type="button" className={quietButton} onClick={() => void window.netlifyIdentity?.logout()}>
              Log out
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
