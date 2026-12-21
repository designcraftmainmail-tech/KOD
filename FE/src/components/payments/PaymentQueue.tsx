import { useState } from "react";
import { asOf } from "../../data/register";
import type { Payment } from "../../data/payments";
import PaymentProfile from "./PaymentProfile";
import { Link } from "react-router";

type QueueEntry = Pick<Payment, "name" | "id" | "amount" | "category" | "date" | "status">;

export default function PaymentQueue<T extends QueueEntry>({ rows, onView, today = asOf, showPaymentsLink = false }: {
  rows: T[];
  onView: (row: T) => void;
  today?: string;
  showPaymentsLink?: boolean;
}) {
  const [tab, setTab] = useState("All");
  const queue = rows.filter(row => row.status === "Pending" &&
    (tab === "All" || (tab === "Collections" ? row.amount > 0 : row.amount < 0)));
  return (
    <aside className="dash-panel payment-queue">
      <div className="flex items-center justify-between">
        <h2 className="text-lg">Payment Queue</h2>
        {showPaymentsLink && <Link className="dash-arrow" to="/payments" aria-label="Open Payments">↗</Link>}
      </div>
      <div className="my-4 flex w-fit rounded-full bg-field">
        {["All", "Collections", "Sponsor Payouts"].map(label => (
          <button key={label} className="dash-chip" aria-pressed={tab === label} onClick={() => setTab(label)}>{label}</button>
        ))}
      </div>
      <div className="min-h-0 overflow-y-auto pr-2">
        {!queue.length && <p className="py-6 text-muted">No pending payments.</p>}
        {["Overdue", "Due Today", "Upcoming"].map(group => {
          const entries = queue.filter(row => (row.date < today ? "Overdue" : row.date === today ? "Due Today" : "Upcoming") === group);
          return entries.length > 0 && (
            <section key={group}>
              <h3 className="my-3 font-medium text-amber-300">◷ &nbsp; {group}</h3>
              {entries.map(row => (
                <button key={row.id} onClick={() => onView(row)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 border-b border-white/15 py-3 hover:bg-white/5">
                  <PaymentProfile row={row} queue />
                  <span className="whitespace-nowrap">{row.amount > 0 && "+"}{row.amount.toLocaleString("en-US")} <small>LKR</small></span>
                </button>
              ))}
            </section>
          );
        })}
      </div>
    </aside>
  );
}
