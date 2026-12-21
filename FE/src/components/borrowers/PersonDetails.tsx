import { useRef } from "react";
import { balances, type Person } from "../../data/borrowers";
import { money } from "../../data/loans";
import { displayDate } from "../../data/payments";
import { useToast } from "../../context/useToast";
import { Avatar } from "./Directory";
import RecentPayments from "./RecentPayments";
import CollapsibleSection from "../CollapsibleSection";

type Props = { person: Person; month: string; edit: () => void; update: (person: Person) => void };

export default function PersonDetails({ person, month, edit, update }: Props) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const blockDialog = useRef<HTMLDialogElement>(null);
  const loans = balances(person, month).filter(loan => loan.payment > 0);
  const fields = [
    ["Party Type", person.role], ["Notes", person.notes || "—"],
    ["Email", person.email], ["Phone", person.phone], ["NIC", person.nic],
    ["Date of Birth", person.birthday ? displayDate(person.birthday) : "—"], ["Address", person.address],
    ...(person.bank ? [["Bank", person.bank.name], ["Branch", person.bank.branch], ["Account", "•••• " + person.bank.account.slice(-4)]] : []),
  ];
  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-black px-4 py-3">
        <Avatar name={person.name} photo={person.photo} />
        <div className="min-w-0 flex-[1_1_8rem] wrap-anywhere">
          <h2 className="text-base font-semibold">{person.name}</h2>
          <p>{person.id}</p><p>{person.phone}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className={`size-3 shrink-0 rounded-full ${person.blocked ? "bg-red-500" : "bg-green-500"}`}>
            <span className="sr-only">{person.blocked ? "Blocked" : "Active"}</span>
          </span>
          <button className="size-10 cursor-pointer rounded-full text-xl hover:bg-white/15" onClick={edit} aria-label="Edit profile">✎</button>
          <button className="min-h-10 cursor-pointer rounded-full bg-red-900 px-4 py-2 font-semibold hover:bg-red-800"
            aria-haspopup={person.blocked ? undefined : "dialog"}
            onClick={() => {
              if (person.blocked) update({ ...person, blocked: false });
              else blockDialog.current?.showModal();
            }}>
            {person.blocked ? "Unblock" : "Block"} {person.role}
          </button>
        </div>
      </div>
      <dialog ref={blockDialog} className="payment-dialog text-sm" aria-labelledby="block-title" aria-describedby="block-description">
        <h2 id="block-title" className="text-lg font-semibold">Block {person.role.toLowerCase()}?</h2>
        <p id="block-description" className="wrap-anywhere">
          Block <strong>{person.name}</strong> ({person.id})? You can unblock this account from the profile later.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="min-h-11 cursor-pointer rounded-full bg-field hover:bg-white/15 focus-visible:underline"
            onClick={() => blockDialog.current?.close()}>Cancel</button>
          <button type="button" className="min-h-11 cursor-pointer rounded-full bg-red-700 font-semibold hover:bg-red-800 focus-visible:underline"
            onClick={() => {
              blockDialog.current?.close();
              update({ ...person, blocked: true });
            }}>Block {person.role}</button>
        </div>
      </dialog>
      <CollapsibleSection title={"Current Agreements"}>
      {!loans.length && <p className="py-4 text-muted">No active loans for this month.</p>}
      {loans.map(loan => (
        <dl key={loan.id} className="dash-panel mt-3 grid grid-cols-2 items-center gap-4 p-4 sm:grid-cols-5">
          <div><dt>Agreement &amp; Issue Date</dt><dd>{loan.id}<small>{loan.issued}</small></dd></div>
          <div><dt>Loan Value</dt><dd>{money(loan.principal)}</dd></div>
          <div><dt>Interest Rate</dt><dd>{loan.rate}</dd></div>
          <div><dt>Next Payment</dt><dd>{money(loan.payment)}<small>{loan.due}</small></dd></div>
          <div className="col-span-2 text-right sm:col-span-1"><dt>Progress</dt><dd>{loan.percent}% paid<progress aria-label="Loan progress" max={100} value={loan.percent} /></dd></div>
        </dl>
      ))}
      </CollapsibleSection>
      <CollapsibleSection title="Personal Details" className="my-4">
      <dl className="dash-panel mx-2 mt-4 grid grid-cols-2 gap-5 p-5 sm:grid-cols-4">
        {fields.map(([label, value]) => <div key={label} className={label === "Address" ? "col-span-full" : "wrap-anywhere"}>
          <dt>{label}</dt><dd>{value}</dd>
        </div>)}
      </dl>
      <div className="flex flex-wrap items-center gap-3 px-3 py-6">
        <input hidden ref={input} type="file" multiple accept=".jpg,.jpeg,.png,.pdf" onChange={event => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (files.some(file => !["image/jpeg", "image/png", "application/pdf"].includes(file.type) || file.size > 5000000)) {
            toast("error", "Select JPG, PNG or PDF files up to 5 MB each.");
            return;
          }
          update({ ...person, files: [...new Set([...person.files, ...files])] });
        }} />
        <button className="flex cursor-pointer items-center gap-3 text-left" onClick={() => input.current?.click()}>
          <span className="grid size-10 place-items-center rounded-lg bg-white text-xl text-black">↑</span>
          <span>Upload Documents<small>JPG, PNG or PDF · 5 MB each</small><span className="text-sky-300">Choose file</span></span>
        </button>
        {person.files.map(file => (
          <button key={file.name + file.lastModified} className="max-w-32 cursor-pointer truncate rounded-xl bg-white/10 p-3"
            onClick={() => {
              const url = URL.createObjectURL(file);
              window.open(url, "_blank", "noopener,noreferrer");
              setTimeout(() => URL.revokeObjectURL(url), 60000);
            }}>{file.name}</button>
        ))}
      </div>
      </CollapsibleSection>
      <CollapsibleSection title="Recent Payments" className="recent-payments">
        <RecentPayments key={person.id + month} person={person} month={month} />
      </CollapsibleSection>
    </div>
  );
}
