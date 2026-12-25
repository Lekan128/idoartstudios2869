/*
 * The invoice's shape and arithmetic, shared by the invoice page (src/invoice) and the
 * server function (netlify/functions/invoices.mts), so the history list and the
 * document can never disagree about a total.
 */

export type AmountMode = "percent" | "flat";

export interface LineItem {
  description: string;
  quantity: string;
  rate: string;
}

export interface TaxLine {
  label: string;
  value: string;
  mode: AmountMode;
}

/** Amounts are kept as typed ("7.", "") and only read as numbers by invoiceTotals. */
export interface Invoice {
  number: string;
  currency: string;
  issueDate: string;
  dueDate: string;
  from: string;
  billTo: string;
  items: LineItem[];
  discount: { value: string; mode: AmountMode };
  taxes: TaxLine[];
  delivery: string;
  amountPaid: string;
  paymentDetails: string;
  notes: string;
}

/** What the owner saves once and gets on every new invoice. */
export type InvoiceDefaults = Pick<Invoice, "currency" | "from" | "taxes" | "paymentDetails" | "notes">;

export interface InvoiceSummary {
  number: string;
  /** Null for older invoices, which are listed by number only. */
  details: { customer: string; issueDate: string; currency: string; total: number; balance: number } | null;
}

export interface InvoiceLibrary {
  defaults: InvoiceDefaults | null;
  invoices: InvoiceSummary[];
}

/** An empty or unreadable amount counts as 0, and nothing on an invoice is negative. */
export function toAmount(text: string): number {
  const value = Number(text.replace(/,/g, "").trim());
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** 2 for naira and dollars, 0 for currencies with no minor unit. */
function currencyDigits(currency: string): number {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

export function invoiceTotals(invoice: Invoice) {
  const factor = 10 ** currencyDigits(invoice.currency);
  // toPrecision drops binary noise first, so 1.005 rounds to 1.01 rather than 1.00.
  const round = (n: number) => Math.round(Number((n * factor).toPrecision(14))) / factor;
  const share = (base: number, value: string, mode: AmountMode) =>
    round(mode === "percent" ? (base * toAmount(value)) / 100 : toAmount(value));

  const lines = invoice.items.map((item) => round(toAmount(item.quantity) * toAmount(item.rate)));
  const subtotal = round(lines.reduce((sum, n) => sum + n, 0));
  const discount = Math.min(subtotal, share(subtotal, invoice.discount.value, invoice.discount.mode));
  // Tax is charged on the discounted work, and not on delivery.
  const taxable = round(subtotal - discount);
  const taxes = invoice.taxes.map((tax) => share(taxable, tax.value, tax.mode));
  const delivery = round(toAmount(invoice.delivery));
  const total = round(taxable + taxes.reduce((sum, n) => sum + n, 0) + delivery);
  const paid = round(toAmount(invoice.amountPaid));
  return { lines, subtotal, discount, taxes, delivery, total, paid, balance: round(total - paid) };
}

export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);
}

/** One more than the highest number used so far, keeping its prefix: INV-0007 → INV-0008. */
export function nextNumber(used: string[]): string {
  let best = { prefix: "INV-", value: 0, width: 4 };
  for (const number of used) {
    const match = /^(.*?)(\d{1,9})$/.exec(number);
    if (match && Number(match[2]) > best.value) {
      best = { prefix: match[1], value: Number(match[2]), width: match[2].length };
    }
  }
  return best.prefix + String(best.value + 1).padStart(best.width, "0");
}
