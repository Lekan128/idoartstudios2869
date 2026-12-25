import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { formatMoney, invoiceTotals, nextNumber } from "../lib/invoice";
import type { AmountMode, Invoice, InvoiceDefaults, InvoiceLibrary, InvoiceSummary, LineItem, TaxLine } from "../lib/invoice";
import siteData from "../data/site.json";
import { ApiError, errorText, loadInvoice, saveDefaults, saveInvoice } from "./api";
import InvoicePaper from "./InvoicePaper";
import { inputClass, primaryButton, quietButton, textButton } from "./ui";

const COMMON_CURRENCIES = ["NGN", "USD", "GBP", "EUR"];
const CURRENCIES = [
  ...COMMON_CURRENCIES,
  ...Intl.supportedValuesOf("currency").filter((code) => !COMMON_CURRENCIES.includes(code)),
];

const EMPTY_ITEM: LineItem = { description: "", quantity: "1", rate: "" };
/** Nigeria's standard VAT rate, as a starting point: the name and rate are editable. */
const NEW_TAX: TaxLine = { label: "VAT", value: "7.5", mode: "percent" };

const FIRST_DEFAULTS: InvoiceDefaults = {
  currency: "NGN",
  from: `${siteData.brandName}\n${siteData.whatsappNumber}`,
  taxes: [],
  paymentDetails: "",
  notes: "",
};

/** Today in the owner's own timezone, as YYYY-MM-DD. */
const today = () => new Date().toLocaleDateString("en-CA");

const newInvoice = (defaults: InvoiceDefaults | null, used: InvoiceSummary[]): Invoice => ({
  ...FIRST_DEFAULTS,
  ...defaults,
  number: nextNumber(used.map((i) => i.number)),
  issueDate: today(),
  dueDate: "",
  billTo: "",
  items: [EMPTY_ITEM],
  discount: { value: "", mode: "percent" },
  delivery: "",
  amountPaid: "",
});

const replaceAt = <T,>(list: T[], index: number, patch: Partial<T>) =>
  list.map((entry, i) => (i === index ? { ...entry, ...patch } : entry));

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-neutral-800">
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-pink-100">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

function AmountInput({ name, value, onChange }: { name: string; value: string; onChange: (value: string) => void }) {
  return (
    <input
      aria-label={name}
      inputMode="decimal"
      placeholder="0"
      value={value}
      // Digits, one decimal point and thousands commas: never a silently ignored "5k".
      onChange={(e) => /^[\d,]*\.?\d*$/.test(e.target.value) && onChange(e.target.value)}
      className={inputClass}
    />
  );
}

function ModeSelect({ name, value, currency, onChange }: {
  name: string;
  value: AmountMode;
  currency: string;
  onChange: (mode: AmountMode) => void;
}) {
  return (
    <select
      aria-label={name}
      value={value}
      onChange={(e) => onChange(e.target.value as AmountMode)}
      className={inputClass}
    >
      <option value="percent">%</option>
      <option value="flat">{currency}</option>
    </select>
  );
}

export default function InvoiceEditor({ library }: { library: InvoiceLibrary }) {
  const [saved, setSaved] = useState(library.invoices);
  const [defaults, setDefaults] = useState(library.defaults);
  const [invoice, setInvoice] = useState(() => newInvoice(library.defaults, library.invoices));
  /** A saved invoice keeps its number for good; only a new one can be renumbered. */
  const [isNew, setIsNew] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Browsers suggest the page title as the PDF's file name.
  useEffect(() => {
    const customer = invoice.billTo.trim().split("\n")[0];
    document.title = ["Invoice", invoice.number, customer].filter(Boolean).join(" ").replace(/[\\/:*?"<>|]/g, "-");
  }, [invoice.number, invoice.billTo]);

  const set = (patch: Partial<Invoice>) => {
    setInvoice((prev) => ({ ...prev, ...patch }));
    setDirty(true);
    setMessage(null);
  };

  /** Runs one server request with the buttons disabled, reporting how it went. */
  const run = async (action: () => Promise<string | null>): Promise<boolean> => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await action();
      if (text) setMessage({ text, isError: false });
      return true;
    } catch (error) {
      const loggedOut = error instanceof ApiError && error.status === 401;
      if (loggedOut) window.netlifyIdentity?.open("login");
      setMessage({ text: loggedOut ? "Log in again, then try once more." : errorText(error), isError: true });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const problem = () => {
    if (!invoice.number.trim()) return "Give the invoice a number.";
    if (!invoice.billTo.trim()) return "Fill in who the invoice is for.";
    if (invoiceTotals(invoice).subtotal <= 0) return "Add at least one item with a price.";
    return null;
  };

  const save = async (): Promise<boolean> => {
    const missing = problem();
    if (missing) {
      setMessage({ text: missing, isError: true });
      return false;
    }
    return run(async () => {
      const toSave = { ...invoice, number: invoice.number.trim() };
      const summary = await saveInvoice(toSave, isNew);
      setInvoice(toSave);
      setSaved((prev) =>
        isNew ? [summary, ...prev] : prev.map((entry) => (entry.number === summary.number ? summary : entry)),
      );
      setIsNew(false);
      setDirty(false);
      return `${summary.number} saved.`;
    });
  };

  const savePdf = async () => {
    // Saved first, so every invoice sent out has a record.
    if ((dirty || isNew) && !(await save())) return;
    window.print();
  };

  const mayDiscard = () => !dirty || window.confirm("Discard the changes you haven't saved?");

  const startNew = () => {
    if (!mayDiscard()) return;
    setInvoice(newInvoice(defaults, saved));
    setIsNew(true);
    setDirty(false);
    setMessage(null);
  };

  const open = async (number: string) => {
    if (!mayDiscard()) return;
    await run(async () => {
      setInvoice(await loadInvoice(number));
      setIsNew(false);
      setDirty(false);
      window.scrollTo({ top: 0 });
      return `${number} opened.`;
    });
  };

  const rememberDefaults = () =>
    run(async () => {
      const { currency, from, taxes, paymentDetails, notes } = invoice;
      const next = { currency, from, taxes, paymentDetails, notes };
      await saveDefaults(next);
      setDefaults(next);
      return "New invoices will start with these details.";
    });

  const { currency, items, taxes, discount } = invoice;

  return (
    <div className="min-h-screen bg-pink-50 text-neutral-900 print:min-h-0 print:bg-white">
      <header className="sticky top-0 z-10 border-b border-pink-100 bg-white print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <h1 className="mr-auto text-xl font-bold">Invoices</h1>
          <button type="button" className={quietButton} disabled={busy} onClick={startNew}>
            New
          </button>
          <button type="button" className={quietButton} disabled={busy} onClick={() => void save()}>
            Save
          </button>
          <button type="button" className={primaryButton} disabled={busy} onClick={() => void savePdf()}>
            Save PDF
          </button>
          <button type="button" className={textButton} onClick={() => mayDiscard() && void window.netlifyIdentity?.logout()}>
            Log out
          </button>
        </div>
        <p
          role="status"
          className={
            message
              ? `px-4 py-2 text-center text-sm font-bold ${message.isError ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`
              : "sr-only"
          }
        >
          {message?.text}
        </p>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-2 print:block print:max-w-none print:p-0">
        <fieldset disabled={busy} className="min-w-0 space-y-5 print:hidden">
          <Section title="Invoice">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Number">
                <input
                  value={invoice.number}
                  maxLength={40}
                  readOnly={!isNew}
                  onChange={(e) => set({ number: e.target.value })}
                  className={`${inputClass} read-only:text-neutral-500`}
                />
              </Field>
              <Field label="Currency">
                <select value={currency} onChange={(e) => set({ currency: e.target.value })} className={inputClass}>
                  {CURRENCIES.map((code) => (
                    <option key={code}>{code}</option>
                  ))}
                </select>
              </Field>
              <Field label="Date">
                <input type="date" value={invoice.issueDate} onChange={(e) => set({ issueDate: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Due date (optional)">
                <input
                  type="date"
                  min={invoice.issueDate}
                  value={invoice.dueDate}
                  onChange={(e) => set({ dueDate: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Bill to">
              <textarea
                rows={3}
                placeholder={"Customer name\nAddress, phone or email"}
                value={invoice.billTo}
                onChange={(e) => set({ billTo: e.target.value })}
                className={inputClass}
              />
            </Field>
          </Section>

          <Section title="Items">
            {items.map((item, i) => (
              <div key={i} className="space-y-3 border-b border-pink-100 pb-4">
                <Field label={`Item ${i + 1}`}>
                  <textarea
                    rows={2}
                    placeholder="e.g. Live caricature, 4 hours"
                    value={item.description}
                    onChange={(e) => set({ items: replaceAt(items, i, { description: e.target.value }) })}
                    className={inputClass}
                  />
                </Field>
                <div className="grid grid-cols-[1fr_2fr] gap-3">
                  <Field label="Quantity">
                    <AmountInput
                      name={`Item ${i + 1} quantity`}
                      value={item.quantity}
                      onChange={(quantity) => set({ items: replaceAt(items, i, { quantity }) })}
                    />
                  </Field>
                  <Field label={`Rate (${currency})`}>
                    <AmountInput
                      name={`Item ${i + 1} rate`}
                      value={item.rate}
                      onChange={(rate) => set({ items: replaceAt(items, i, { rate }) })}
                    />
                  </Field>
                </div>
                {items.length > 1 && (
                  <button type="button" className={textButton} onClick={() => set({ items: items.filter((_, n) => n !== i) })}>
                    Remove item {i + 1}
                  </button>
                )}
              </div>
            ))}
            <button type="button" className={quietButton} onClick={() => set({ items: [...items, EMPTY_ITEM] })}>
              Add item
            </button>
          </Section>

          <Section title="Tax, discount and payments">
            {taxes.map((tax, i) => (
              <div key={i}>
                <div className="grid grid-cols-[2fr_1.3fr_1.3fr] gap-3">
                  <input
                    aria-label={`Tax ${i + 1} name`}
                    placeholder="Tax name"
                    value={tax.label}
                    onChange={(e) => set({ taxes: replaceAt(taxes, i, { label: e.target.value }) })}
                    className={inputClass}
                  />
                  <AmountInput
                    name={`Tax ${i + 1} amount`}
                    value={tax.value}
                    onChange={(value) => set({ taxes: replaceAt(taxes, i, { value }) })}
                  />
                  <ModeSelect
                    name={`Tax ${i + 1} type`}
                    value={tax.mode}
                    currency={currency}
                    onChange={(mode) => set({ taxes: replaceAt(taxes, i, { mode }) })}
                  />
                </div>
                <button type="button" className={textButton} onClick={() => set({ taxes: taxes.filter((_, n) => n !== i) })}>
                  Remove {tax.label.trim() || "tax"}
                </button>
              </div>
            ))}
            <button type="button" className={quietButton} onClick={() => set({ taxes: [...taxes, NEW_TAX] })}>
              Add tax
            </button>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="text-sm font-semibold text-neutral-800 sm:col-span-2">
                <span className="mb-1.5 block">Discount</span>
                <div className="grid grid-cols-2 gap-3">
                  <AmountInput name="Discount" value={discount.value} onChange={(value) => set({ discount: { ...discount, value } })} />
                  <ModeSelect
                    name="Discount type"
                    value={discount.mode}
                    currency={currency}
                    onChange={(mode) => set({ discount: { ...discount, mode } })}
                  />
                </div>
              </div>
              <Field label={`Delivery (${currency})`}>
                <AmountInput name="Delivery" value={invoice.delivery} onChange={(delivery) => set({ delivery })} />
              </Field>
              <Field label={`Already paid (${currency})`}>
                <AmountInput name="Already paid" value={invoice.amountPaid} onChange={(amountPaid) => set({ amountPaid })} />
              </Field>
            </div>
          </Section>

          <Section title="Your details">
            <Field label="From">
              <textarea rows={3} value={invoice.from} onChange={(e) => set({ from: e.target.value })} className={inputClass} />
            </Field>
            <Field label="How to pay">
              <textarea
                rows={3}
                placeholder={"Bank name\nAccount name\nAccount number"}
                value={invoice.paymentDetails}
                onChange={(e) => set({ paymentDetails: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Notes">
              <textarea
                rows={2}
                placeholder="Terms, or a thank you"
                value={invoice.notes}
                onChange={(e) => set({ notes: e.target.value })}
                className={inputClass}
              />
            </Field>
            <button type="button" className={quietButton} onClick={() => void rememberDefaults()}>
              Use for new invoices
            </button>
            <p className="text-sm text-neutral-600">Remembers these details, the currency and the taxes above.</p>
          </Section>
        </fieldset>

        {/* On large screens the preview stays in view beside the form, just under the
            header, and scrolls by itself when it's taller than the window. */}
        <div className="min-w-0 space-y-6 lg:sticky lg:top-[5.5rem] lg:-m-1 lg:max-h-[calc(100dvh-6.5rem)] lg:self-start lg:overflow-y-auto lg:p-1 print:static print:m-0 print:max-h-none print:overflow-visible print:p-0">
          <InvoicePaper invoice={invoice} />

          <div className="print:hidden">
            <Section title="Saved invoices">
              {saved.length === 0 && <p className="text-neutral-600">Invoices you save will be listed here.</p>}
              <ul className="max-h-96 divide-y divide-pink-100 overflow-y-auto">
                {saved.map(({ number, details }) => (
                  <li key={number}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void open(number)}
                      className="flex w-full items-baseline justify-between gap-4 px-2 py-3 text-left hover:bg-pink-50"
                    >
                      <span className="min-w-0">
                        <span className="block font-bold">{number}</span>
                        {details && (
                          <span className="block truncate text-sm text-neutral-600">
                            {[details.customer, details.issueDate].filter(Boolean).join(" · ")}
                          </span>
                        )}
                      </span>
                      {details && (
                        <span className="shrink-0 text-right">
                          <span className="block font-bold">{formatMoney(details.total, details.currency)}</span>
                          <span className="block text-sm text-neutral-600">
                            {details.balance > 0 ? `${formatMoney(details.balance, details.currency)} due` : "Paid"}
                          </span>
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}
