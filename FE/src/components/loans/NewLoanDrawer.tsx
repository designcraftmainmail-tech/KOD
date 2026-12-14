import { useEffect, useRef, useState } from "react";
import { money, type Loan, type Profile } from "../../data/loans";
import type { FundingTerms } from "../../data/payments";
import Dropdown from "../Dropdown";
import InputField from "../InputField";
import DrawerHeader from "../DrawerHeader";
import DatePicker from "../DatePicker";
import { LoanTermsFields } from "../payments/FundingFields";

const types = [
  { value: "Borrower", label: "New Funding - Sponsor" },
  { value: "Sponsor", label: "New Funding - Loan" },
] as const;
const methods = [
  { value: "Bank Transfer", label: "Bank Transfer" },
  { value: "Cash", label: "Cash" },
];
const format = (date: Date) => date.toLocaleDateString("en-US", { dateStyle: "medium" });

type Props = {
  sequence: number;
  month: string;
  initialProfile: Profile;
  borrowers: Loan[];
  sponsors: Loan[];
  onAdd: (loan: Loan, profile: Profile) => void;
  onClose: () => void;
};

export default function NewLoanDrawer({ sequence, month, initialProfile, borrowers, sponsors, onAdd, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [profile, setProfile] = useState(initialProfile);
  const [contactId, setContactId] = useState("");
  const [adding, setAdding] = useState(false);
  const [mobile, setMobile] = useState("");
  const [sms, setSms] = useState(false);
  const [method, setMethod] = useState("Bank Transfer");
  const [terms, setTerms] = useState<FundingTerms>({
    total: 100000, interest: 7.5, basis: "Year", rate: "Fixed Rate", period: 3, unit: "Year",
  });
  const [amount, setAmount] = useState<string | null>(null);
  const sponsor = profile === "Sponsor";
  const contacts = sponsor ? sponsors : borrowers;
  const selected = contacts.find(item => item.id === contactId) ?? contacts[0];
  const phone = adding ? mobile : selected.phone;
  const number = phone.replace(/[\s()-]/g, "");
  const validPhone = /^\+?[0-9]{7,15}$/.test(number);
  const lastDay = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
  useEffect(() => { dialog.current?.showModal(); }, []);

  function close() {
    dialog.current?.close();
  }

  function resetContact() {
    setContactId("");
    setSms(false);
    setMobile("");
  }

  return (
    <dialog ref={dialog} className="payment-drawer new-loan" aria-labelledby="loan-drawer-heading" onClose={onClose}>
      <form className="flex min-h-full flex-col gap-6" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const principal = terms.total;
        const months = terms.period * (terms.unit === "Year" ? 12 : 1);
        const issueDate = new Date(String(data.get("issue")) + "T00:00:00");
        const dueDate = new Date(issueDate);
        dueDate.setMonth(issueDate.getMonth() + 2, 0);
        dueDate.setDate(Math.min(issueDate.getDate(), dueDate.getDate()));
        const id = (sponsor ? "LIB-" : "LN-") + sequence;
        const name = adding ? String(data.get("name")).trim() : selected.name;
        const received = Number(data.get("amount"));
        onAdd({
          id, name, phone: phone.trim(), principal, months, paid: 0, percent: 0,
          rate: terms.interest + "% / " + terms.basis, method: terms.rate,
          type: sponsor ? "Sponsor funding" : "Personal loan",
          issueDate, dueDate, issued: format(issueDate), due: format(dueDate),
          status: "Upcoming", payment: Math.max(.01, Math.round(principal * 100 / months) / 100),
          settlement: { method, amount: received, notes: String(data.get("notes") ?? "").trim() },
        }, profile);
        close();
        if (!sponsor && sms && validPhone) {
          const message = `KOD: Loan ${id} for ${money(principal)} was recorded on ${format(issueDate)}. First instalment due ${format(dueDate)}.`;
          window.location.href = `sms:${number}?body=${encodeURIComponent(message)}`;
        }
      }}>
        <DrawerHeader id="loan-drawer-heading" title={sponsor ? "New Fund - Sponsor" : "Loan Details"} onClose={close} />
        <div className="grid items-end gap-4 sm:grid-cols-[1.25fr_1fr] sm:gap-8">
          <div>
            <h3>Payment Type</h3>
            <Dropdown label="Payment type" options={types} value={profile} onChange={value => {
              if (value === profile) return;
              setProfile(value);
              setAdding(false);
              resetContact();
            }} />
          </div>
          <DatePicker label="Issue date" name="issue" min={month + "-01"} max={month + "-" + lastDay} defaultValue={month + "-14"} />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <strong>{profile} Details</strong>
            <button type="button" className="cursor-pointer text-xs font-semibold text-sky-200 hover:underline"
              onClick={() => { resetContact(); setAdding(!adding); }}>
              {adding ? "Select existing " + profile : "+ Add New " + profile}
            </button>
          </div>
          {adding ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <InputField label={profile + " name"} name="name" required pattern=".*\S.*" maxLength={60} />
              <InputField label="Mobile number" type="tel" required maxLength={20} value={mobile}
                onChange={event => {
                  const next = event.target.value;
                  event.target.setCustomValidity(/^\+?[0-9]{7,15}$/.test(next.replace(/[\s()-]/g, "")) ? "" : "Enter a valid mobile number.");
                  setMobile(next);
                  setSms(false);
                }} />
            </div>
          ) : (
            <Dropdown label={profile} value={selected.id} onChange={id => { setContactId(id); setSms(false); }}
              options={contacts.map(item => ({ value: item.id, label: item.name + " - " + item.id }))} />
          )}
        </div>
        <LoanTermsFields terms={terms} onChange={setTerms} />
        <h2 className="text-xl font-light">Amount and Settlement Details</h2>
        <div className="grid items-end gap-4 sm:grid-cols-[1.7fr_1fr] sm:gap-8">
          <div>
            <h3>Payment Method</h3>
            <Dropdown label="Payment method" options={methods} value={method} onChange={setMethod} />
          </div>
          <div className="relative">
            <InputField label="Payment amount in LKR" hideLabel type="number" name="amount" required
              min="0.01" max={terms.total} step="0.01" value={amount ?? terms.total.toFixed(2)}
              onChange={event => setAmount(event.target.value)} />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs">LKR</span>
          </div>
        </div>
        {sponsor ? (
          <label className="font-semibold">Notes
            <textarea name="notes" rows={5} maxLength={1000} className="mt-3 block w-full resize-y rounded-lg border border-muted p-3 font-normal focus:border-white" />
          </label>
        ) : (
          <div>
            <h3>SMS Alert</h3>
            <label className="flex min-h-11 items-center gap-3 has-disabled:text-muted">
              <input type="checkbox" className="size-4 accent-white" disabled={!validPhone}
                checked={sms} onChange={event => setSms(event.target.checked)} />
              Send message to {phone || "mobile number"}
            </label>
          </div>
        )}
        <p className="text-xs text-muted">Demo only. Instalments show principal only. Changes reset when you leave Loans.</p>
        <div className="mt-auto flex justify-end gap-3">
          <button type="button" onClick={close} className="min-h-11 cursor-pointer rounded-full bg-field px-6">Cancel</button>
          <button type="submit" className="min-h-11 cursor-pointer rounded-full bg-white px-6 text-black">Add New Loan</button>
        </div>
      </form>
    </dialog>
  );
}
