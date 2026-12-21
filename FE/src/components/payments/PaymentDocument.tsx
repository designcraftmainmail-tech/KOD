import { useEffect, useRef } from "react";
import type { Payment } from "../../data/payments";

const amount = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const date = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
});
const statusColors = {
  Confirmed: "text-green-400",
  Pending: "text-amber-300",
  Returned:"text-red-300", Cancelled: "text-red-300",
};

function Details({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="document-details">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 border-b border-white/35 py-1.5">
          <dt className="shrink-0 font-semibold">{label}</dt>
          <dd className="text-right text-muted wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type Props = { payment: Payment; edit?:()=>void;reverse?:()=>void; onClose: () => void };

export default function PaymentDocument({ payment, edit, reverse, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const incoming = payment.amount > 0;
  const documentType = incoming ? "Receipt" : "Voucher";
  const value = Math.abs(payment.amount);
  const rows: [string, string][] = [
    ["Payment ID",payment.id],["Receipt number",payment.receiptNo],
    ["Party / Item",payment.name],["Account",payment.accountName],
    ["Payment Date", date.format(new Date(payment.date))],
    ["Payment Method", payment.method],
    ["Recorded By", payment.recordedBy],
  ];
  const extra:[string,string][]=[
    ["Destination",payment.destinationName],["Agreement / Asset",payment.code],
    ["Installment",payment.sequence?String(payment.sequence):""],["Category",payment.category],
    ["Reference",payment.reference],["Reverses",payment.original],["Confirmed by",payment.confirmedBy],
    ["Created (UTC)",payment.createdAt],["Memo",payment.memo],
  ];
  rows.push(...extra.filter(([,value])=>value));
  if (payment.receipt) rows.push(["Attachment", payment.receipt.name]);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="document-title" className="payment-document" data-direction={incoming ? "in" : "out"}>
      <div className="mb-6 flex items-center justify-between">
        <h2 id="document-title" className="text-lg font-bold">Payment {documentType}</h2>
        <button type="button" className="grid size-10 cursor-pointer place-items-center rounded-full text-2xl font-light hover:bg-white/10"
          aria-label="Close payment details" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <div className="document-banner">
        <h3 className="font-semibold">{payment.kind}</h3>
        <p className="my-4 flex items-center gap-3 font-bold tabular-nums">
          <span className="text-xs">LKR</span>
          <span className="text-2xl">{amount.format(value)}</span>
        </p>
        <span className={`inline-flex items-center gap-2 rounded-full border bg-black/55 px-3 py-1 text-xs ${statusColors[payment.status]}`}>
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          <span className="text-white">{payment.status}</span>
        </span>
      </div>
      <Details rows={rows} />
      {payment.allocation && (
        <>
          <h3 className="mt-7 font-semibold">Instalment Allocation</h3>
          <Details rows={[
            ["Principal", "LKR " + amount.format((payment.cents-payment.interest-payment.fees)/100)],
            ["Interest", "LKR " + amount.format(payment.allocation.interest)],
            ["Fees", "LKR " + amount.format(payment.allocation.fees)],
          ]} />
        </>
      )}
      <p className="mt-4 text-xs text-muted">Local record · Not proof of payment</p>
      <div className="mt-5 flex flex-wrap items-center justify-end gap-4 sm:gap-8">
        <button type="button" onClick={() => dialog.current?.close()}
          className="min-h-11 cursor-pointer rounded-full bg-white px-7 font-medium text-black hover:bg-neutral-200">Close</button>
        {edit&&<button className="dash-chip" onClick={edit}>Edit payment</button>}
        {reverse&&<button className="dash-chip" onClick={reverse}>Reverse payment</button>}
        <button type="button" onClick={() => window.print()}
          className="flex min-h-11 cursor-pointer items-center gap-3 font-medium hover:underline">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path d="M6 8V3h12v5M6 18H3V8h18v10h-3M6 14h12v7H6zM16 11h2" />
          </svg>
          Print {documentType}
        </button>
      </div>
    </dialog>
  );
}
