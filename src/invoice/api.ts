import type { Invoice, InvoiceDefaults, InvoiceLibrary, InvoiceSummary } from "../lib/invoice";

interface IdentityUser {
  email: string;
  /** The access token, renewed first if it has expired. */
  jwt(): Promise<string>;
}

/** The parts of the Netlify Identity widget used here (loaded by invoice/index.html). */
interface IdentityWidget {
  currentUser(): IdentityUser | null;
  open(tab: "login"): void;
  close(): void;
  logout(): Promise<void>;
  on(event: "init" | "login", callback: (user: IdentityUser | null) => void): void;
  on(event: "logout", callback: () => void): void;
}

declare global {
  interface Window {
    netlifyIdentity?: IdentityWidget;
  }
}

/**
 * The widget announces "init" once, as the page finishes loading. Listening from here,
 * rather than from a React effect, guarantees it isn't missed.
 */
export const identityReady = new Promise<IdentityUser | null>((resolve) => {
  window.netlifyIdentity?.on("init", resolve);
});

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function call<T>(query: string, body?: unknown): Promise<T> {
  const token = await window.netlifyIdentity
    ?.currentUser()
    ?.jwt()
    .catch((error: unknown) => {
      // A session that can't be renewed is dropped by the widget; otherwise it's the network.
      if (window.netlifyIdentity?.currentUser()) throw error;
      return null;
    });
  if (!token) throw new ApiError(401, "Please log in.");
  const res = await fetch(`/.netlify/functions/invoices${query}`, {
    method: body === undefined ? "GET" : "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw new ApiError(res.status, data?.error ?? "Couldn't reach the server.");
  return data as T;
}

export const loadLibrary = () => call<InvoiceLibrary>("");
export const loadInvoice = (number: string) => call<Invoice>(`?number=${encodeURIComponent(number)}`);
export const saveInvoice = (invoice: Invoice, isNew: boolean) =>
  call<InvoiceSummary>(`?number=${encodeURIComponent(invoice.number)}${isNew ? "&new" : ""}`, invoice);
export const saveDefaults = (defaults: InvoiceDefaults) => call<{ ok: true }>("?defaults", defaults);

export const errorText = (error: unknown) =>
  error instanceof ApiError ? error.message : "Couldn't connect. Check your internet and try again.";
