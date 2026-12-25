import siteData from "../data/site.json";
import { formatMoney, invoiceTotals, toAmount } from "../lib/invoice";
import type { Invoice } from "../lib/invoice";

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const label = "font-display text-xs font-bold uppercase tracking-wide text-pink-700";

function TextBlock({ title, text }: { title: string; text: string }) {
  if (!text.trim()) return null;
  return (
    <div className="break-inside-avoid">
      <h3 className={label}>{title}</h3>
      <p className="mt-1 whitespace-pre-line text-sm text-neutral-700 wrap-anywhere">{text.trim()}</p>
    </div>
  );
}

function TotalRow({ name, amount }: { name: string; amount: string }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="text-neutral-600">{name}</dt>
      <dd className="whitespace-nowrap font-semibold">{amount}</dd>
    </div>
  );
}

/** The invoice the customer receives: the live preview, and exactly what is printed. */
export default function InvoicePaper({ invoice }: { invoice: Invoice }) {
  const totals = invoiceTotals(invoice);
  const money = (amount: number) => formatMoney(amount, invoice.currency);
  const rateNote = (value: string, mode: string) => (mode === "percent" ? ` (${toAmount(value)}%)` : "");
  const settled = totals.total > 0 && totals.balance <= 0;

  return (
    <article className="invoice-paper bg-white p-5 text-neutral-900 shadow-sm ring-1 ring-pink-100 sm:p-8 print:shadow-none print:ring-0">
      <header className="flex items-start justify-between gap-4 border-b-4 border-pink-600 pb-5">
        <img src={siteData.logo} alt={siteData.brandName} className="h-20 w-auto sm:h-28 print:h-28" />
        <div className="text-right">
          <h2 className="text-3xl font-bold text-pink-600 sm:text-4xl print:text-4xl">Invoice</h2>
          <p className="mt-1 font-bold wrap-anywhere">{invoice.number}</p>
        </div>
      </header>

      <div className="mt-6 grid gap-5 sm:grid-cols-3 print:grid-cols-3">
        <TextBlock title="From" text={invoice.from} />
        <TextBlock title="Bill to" text={invoice.billTo} />
        <dl className="space-y-3 text-sm sm:col-start-3 sm:text-right print:col-start-3 print:text-right">
          {invoice.issueDate && (
            <div>
              <dt className={label}>Date</dt>
              <dd className="mt-1 text-neutral-700">{formatDate(invoice.issueDate)}</dd>
            </div>
          )}
          {invoice.dueDate && (
            <div>
              <dt className={label}>Due</dt>
              <dd className="mt-1 text-neutral-700">{formatDate(invoice.dueDate)}</dd>
            </div>
          )}
        </dl>
      </div>

      <table className="mt-7 w-full text-left text-sm">
        <thead>
          <tr className="bg-pink-600 text-white">
            <th className="px-2 py-2 sm:px-3">Description</th>
            <th className="px-2 py-2 text-right">Qty</th>
            <th className="px-2 py-2 text-right">Rate</th>
            <th className="px-2 py-2 text-right sm:px-3">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, i) =>
            // A row left blank in the form isn't sent to the customer.
            !item.description.trim() && totals.lines[i] === 0 ? null : (
            <tr key={i} className="break-inside-avoid border-b border-pink-100 align-top">
              <td className="whitespace-pre-line px-2 py-2.5 wrap-anywhere sm:px-3">{item.description}</td>
              <td className="px-2 py-2.5 text-right">{toAmount(item.quantity)}</td>
              <td className="px-2 py-2.5 text-right">{money(toAmount(item.rate))}</td>
              <td className="px-2 py-2.5 text-right font-semibold sm:px-3">{money(totals.lines[i])}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-4 max-w-xs break-inside-avoid">
        <TotalRow name="Subtotal" amount={money(totals.subtotal)} />
        {totals.discount > 0 && (
          <TotalRow
            name={`Discount${rateNote(invoice.discount.value, invoice.discount.mode)}`}
            amount={`−${money(totals.discount)}`}
          />
        )}
        {invoice.taxes.map((tax, i) =>
          totals.taxes[i] > 0 ? (
            <TotalRow
              key={i}
              name={`${tax.label.trim() || "Tax"}${rateNote(tax.value, tax.mode)}`}
              amount={money(totals.taxes[i])}
            />
          ) : null,
        )}
        {totals.delivery > 0 && <TotalRow name="Delivery" amount={money(totals.delivery)} />}
        <TotalRow name="Total" amount={money(totals.total)} />
        {totals.paid > 0 && <TotalRow name="Paid" amount={`−${money(totals.paid)}`} />}
        <div className="mt-2 flex items-baseline justify-between gap-4 rounded-xl bg-pink-50 px-3 py-3 font-extrabold">
          <dt>{settled ? "Paid in full" : "Balance due"}</dt>
          <dd className="whitespace-nowrap text-lg text-pink-700">{money(Math.max(0, totals.balance))}</dd>
        </div>
      </dl>

      <div className="mt-7 space-y-5">
        <TextBlock title="How to pay" text={invoice.paymentDetails} />
        <TextBlock title="Notes" text={invoice.notes} />
      </div>
    </article>
  );
}
