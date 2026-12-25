import { getStore } from "@netlify/blobs";
import { invoiceTotals } from "../../src/lib/invoice.ts";
import type { Invoice, InvoiceDefaults, InvoiceLibrary, InvoiceSummary } from "../../src/lib/invoice.ts";

/*
 * Saved invoices and the owner's defaults (address, bank details, tax).
 *
 * This is the lock on the invoice page. Being logged in is NOT enough: the account must
 * hold the "invoices" role, which can only be granted in the Netlify dashboard. Hiding
 * things in the page itself protects nothing, so every request is checked here.
 */

const ROLE = "invoices";
const MAX_BODY = 200_000;
/** Newest invoices listed with customer and total; older ones are listed by number. */
const DETAILED = 100;

const reply = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Asks Netlify Identity who the token belongs to, so forged or expired ones fail. */
async function authorize(req: Request): Promise<Response | null> {
  const token = req.headers.get("authorization");
  if (!token?.startsWith("Bearer ")) return reply(401, { error: "Please log in." });

  const res = await fetch(`${process.env.URL}/.netlify/identity/user`, { headers: { Authorization: token } });
  if (res.status >= 500) throw new Error(`Identity answered ${res.status}`);
  if (!res.ok) return reply(401, { error: "Please log in again." });

  // app_metadata is only writable from the dashboard; user_metadata is the user's own.
  const user = (await res.json()) as { app_metadata?: { roles?: unknown } };
  const roles = user.app_metadata?.roles;
  if (!Array.isArray(roles) || !roles.includes(ROLE)) {
    return reply(403, { error: "This account isn't allowed to create invoices." });
  }
  return null;
}

const keyFor = (number: string) => `invoice/${encodeURIComponent(number)}`;

function summarize(invoice: Invoice): InvoiceSummary {
  const { total, balance } = invoiceTotals(invoice);
  return {
    number: invoice.number,
    details: {
      customer: invoice.billTo.trim().split("\n")[0],
      issueDate: invoice.issueDate,
      currency: invoice.currency,
      total,
      balance,
    },
  };
}

export default async (req: Request): Promise<Response> => {
  try {
    const denied = await authorize(req);
    if (denied) return denied;

    const store = getStore({ name: "invoices", consistency: "strong" });
    const params = new URL(req.url).searchParams;
    const number = params.get("number")?.trim();

    if (req.method === "GET" && number) {
      const invoice = await store.get(keyFor(number), { type: "json" });
      return invoice ? reply(200, invoice) : reply(404, { error: "That invoice wasn't found." });
    }

    if (req.method === "GET") {
      const [{ blobs }, defaults] = await Promise.all([
        store.list({ prefix: "invoice/" }),
        store.get("defaults", { type: "json" }) as Promise<InvoiceDefaults | null>,
      ]);
      const numbers = blobs
        .map((blob) => decodeURIComponent(blob.key.slice("invoice/".length)))
        .sort((a, b) => b.localeCompare(a, "en", { numeric: true }));
      const invoices = await Promise.all(
        numbers.map(async (n, i): Promise<InvoiceSummary> => {
          const saved = i < DETAILED ? ((await store.get(keyFor(n), { type: "json" })) as Invoice | null) : null;
          return saved ? summarize(saved) : { number: n, details: null };
        }),
      );
      return reply(200, { defaults, invoices } satisfies InvoiceLibrary);
    }

    if (req.method === "PUT") {
      const text = await req.text();
      if (text.length > MAX_BODY) return reply(413, { error: "That invoice is too long to save." });

      if (params.has("defaults")) {
        await store.setJSON("defaults", JSON.parse(text) as InvoiceDefaults);
        return reply(200, { ok: true });
      }

      const invoice = JSON.parse(text) as Invoice;
      if (!number || number.length > 40 || invoice.number !== number) {
        return reply(400, { error: "Give the invoice a number of up to 40 characters." });
      }
      const summary = summarize(invoice); // Also throws on a malformed invoice, before it's stored.
      if (params.has("new")) {
        // Atomic, so two devices can't both issue the same number.
        const { modified } = await store.setJSON(keyFor(number), invoice, { onlyIfNew: true });
        if (!modified) return reply(409, { error: `${number} is already used. Choose another number.` });
      } else {
        await store.setJSON(keyFor(number), invoice);
      }
      return reply(200, summary);
    }

    return reply(405, { error: "Not supported." });
  } catch (error) {
    console.error(error);
    return reply(500, { error: "Something went wrong. Please try again." });
  }
};
