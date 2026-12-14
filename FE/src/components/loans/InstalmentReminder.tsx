import { money, type Loan } from "../../data/loans";
import LoanAlertIcon from "./LoanAlertIcon";

type Props = { loan: Loan; headingId: string; close: () => void };

export default function InstalmentReminder({ loan, headingId, close }: Props) {
  const phone = loan.phone.replace(/[\s()-]/g, "");
  const valid = /^\+?[0-9]{7,15}$/.test(phone);
  const overdue = loan.status === "Overdue";
  const message = `KOD reminder: Your instalment of ${money(loan.payment)} for loan ${loan.id} ${overdue ? "was" : "is"} due on ${loan.due}. Please disregard this message if already paid.`;

  return (
    <div className="grid gap-4 text-sm">
      <h3 id={headingId} className="flex items-center gap-3 text-lg font-semibold">
        <LoanAlertIcon />
        Instalment Reminder
      </h3>
      {loan.payment > 0 ? (
        <p>Send {overdue ? "an overdue" : "an upcoming"} instalment reminder to {loan.name} at <strong className="whitespace-nowrap">{loan.phone}</strong>?</p>
      ) : <p>{loan.id} is paid in full. No instalment is due.</p>}
      <div className="flex justify-end gap-3">
        <button type="button" onClick={close}>Cancel</button>
        <button type="button" className="send-reminder" disabled={!valid || !loan.payment}
          onClick={() => {
            window.location.href = `sms:${phone}?body=${encodeURIComponent(message)}`;
            close();
          }}>Send</button>
      </div>
    </div>
  );
}
