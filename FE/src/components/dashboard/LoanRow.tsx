import { money, type Loan } from "../../data/loans";
import LoanAlertIcon from "../loans/LoanAlertIcon";

const millions = (amount: number) => amount >= 1_000_000
  ? (amount / 1_000_000).toFixed(1) + " M"
  : amount.toLocaleString("en-US");

type Props = { loan: Loan; onAction: (loan: Loan) => void; sponsor: boolean; hiddenOnScreen: boolean };

export default function LoanRow({ loan, onAction, sponsor, hiddenOnScreen }: Props) {
  const color = loan.status === "Overdue" ? "bg-red-600" : loan.percent >= 70 ? "bg-green-600" : "bg-amber-400";
  return (
    <tr className={hiddenOnScreen ? "hidden print:table-row" : undefined}>
      <th scope="row">
        <strong>{loan.id}</strong>
        <span>{loan.issued}</span>
      </th>
      <td>
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="borrower-avatar">
            {loan.name.split(" ").map(part => part[0]).join("")}
          </span>
          <div>
            <strong>{loan.name}</strong>
            <small>{loan.agreement && loan.agreement.kind+" · "}{loan.type}</small>
            <small>{loan.phone}</small>
            <b className="mt-1 block min-[75rem]:hidden print:hidden">{loan.id}</b>
          </div>
        </div>
      </td>
      <td><strong>{money(loan.principal)}</strong></td>
      <td className="text-center">
        <strong>{loan.rate}</strong>
        <small>{loan.method}</small>
      </td>
      <td>
        <strong>{loan.payment ? money(loan.payment) : "Completed"}</strong>
        <span>{loan.due}</span>
      </td>
      <td className="w-1/5 text-right">
        <b>LKR {millions(loan.paid)} / {millions(loan.principal)}</b>
        <small>{loan.percent}% Paid</small>
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-black/50">
          <div className={`h-full rounded-full ${color}`} style={{ width: loan.percent + "%" }} />
        </div>
      </td>
      <td className="text-right">
        <button type="button" disabled={sponsor && !loan.payment && !loan.agreement}
          aria-label={`${loan.agreement ? "View agreement" : sponsor ? "Record payment" : "View alert"} for ${loan.id}, ${loan.status}`}
          className="inline-grid size-10 cursor-pointer place-items-center rounded-full hover:bg-white/10 focus-visible:bg-white/20"
          onClick={() => onAction(loan)}>
          {sponsor ? (
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3 17.25V21h3.75L18 9.75 14.25 6 3 17.25ZM20.7 7.05a1 1 0 0 0 0-1.42l-2.33-2.33a1 1 0 0 0-1.42 0L15.3 4.95l3.75 3.75Z" />
            </svg>
          ) : (
            <LoanAlertIcon />
          )}
        </button>
      </td>
    </tr>
  );
}
