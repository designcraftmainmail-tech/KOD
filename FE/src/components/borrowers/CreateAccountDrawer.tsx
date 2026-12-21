import { asOf } from "../../data/register";
import { partyFor } from "../../data/register";
import { partyTypes, matches, type PartyType } from "../../data/borrowers";
import { useEffect, useRef, useState } from "react";
import type { Person } from "../../data/borrowers";

import InputField from "../InputField";
import DrawerHeader from "../DrawerHeader";
import Dropdown from "../Dropdown";
import DatePicker from "../DatePicker";
import { Avatar } from "./Directory";

const cities = ["Colombo", "Kandy", "Galle", "Jaffna", "Negombo", "Matara", "Kurunegala", "Gampaha"];
const banks = ["Bank of Ceylon", "People’s Bank", "Commercial Bank", "Sampath Bank", "Hatton National Bank", "Seylan Bank", "Nations Trust Bank"];

function AccountChoice({ label, items, defaultValue = "" }: { label: string; items: string[]; defaultValue?: string }) {
  const custom = defaultValue !== "" && !items.includes(defaultValue);
  const [choice, setChoice] = useState(custom ? "Other" : defaultValue);
  const options = [{ value: "", label }, ...[...items, "Other"].map(value => ({ label: value, value }))];
  return (
    <>
      <Dropdown label={label} options={options} value={choice} onChange={setChoice} />
      {choice === "Other"
        ? <InputField label={label} name={label} defaultValue={custom ? defaultValue : ""} required hideLabel pattern=".*\S.*" placeholder={"Enter " + label.toLowerCase()} />
        : <input type="hidden" name={label} value={choice} />}
    </>
  );
}

type Props = {
  existing?: Person;
  people: Person[];
  initialRole: PartyType;
  close: () => void;
  save: (person: Person) => void;
};

export default function CreateAccountDrawer({ people, initialRole, existing, close, save }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} className="payment-drawer account-drawer" aria-labelledby="create-account" onClose={close}>
      <DrawerHeader id="create-account" title={existing ? "Edit Party" : "New Party"} onClose={() => dialog.current?.close()} />
      <AccountForm key={revision} people={people} initialRole={initialRole} existing={existing} save={person => {
        save(person);
        dialog.current?.close();
      }} clear={() => {
        setRevision(current => current + 1);
        dialog.current?.scrollTo(0, 0);
      }} />
    </dialog>
  );
}

function AccountForm({ people, initialRole, existing, save, clear }: Omit<Props, "close"> & { clear: () => void }) {
  const photoInput = useRef<HTMLInputElement>(null);
  const reader = useRef<FileReader | null>(null);
  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState(existing?.name ?? "");
  const [number, setNumber] = useState(existing?.phone.replace(/^\+94\s*/, "") ?? "");
  const [photo, setPhoto] = useState(existing?.photo);
  const [hasBirthday, setHasBirthday] = useState(Boolean(existing?.birthday));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const partyId = existing?.partyId ?? Math.max(0,...people.map(p=>p.partyId))+1;
  const id = existing?.id ?? "P-"+String(partyId).padStart(3,"0");
  const phone = existing && number === existing.phone.replace(/^\+94\s*/, "") ? existing.phone : "+94 " + number.trim().replace(/^0/, "");
  useEffect(() => () => reader.current?.abort(), []);

  function loadPhoto(file: File) {
    reader.current?.abort();
    setBusy(false);
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 5_000_000) {
      setError("Choose a PNG or JPG up to 5 MB.");
      return;
    }
    setError("");
    setBusy(true);
    const next = new FileReader();
    reader.current = next;
    next.onload = () => {
      if (typeof next.result === "string") setPhoto(next.result);
    };
    next.onerror = () => setError("Unable to read this image. Try another file.");
    next.onloadend = () => setBusy(false);
    next.readAsDataURL(file);
  }

  return (
    <form className="grid gap-5" autoComplete="off" onSubmit={event => {
      event.preventDefault();
      if (busy) return;
      const data = new FormData(event.currentTarget);
      const field = (key: string) => String(data.get(key) ?? "").trim();
      const email = field("email");
      if (email && people.some(item => item.id !== existing?.id && item.email.toLowerCase() === email.toLowerCase())) {
        setError("That email or username is already in use.");
        return;
      }
      if (phone !== existing?.phone && !/^\d{9}$/.test(phone.slice(4).replace(/[ -]/g, ""))) {
        setError("Enter nine digits after +94.");
        return;
      }
      const bank = { name: field("Bank"), branch: field("branch"), account: field("account") };
      const hasBank = Object.values(bank).some(Boolean);
      if (hasBank && !Object.values(bank).every(Boolean)) {
        setError("Complete the bank, branch and account number, or leave all three blank.");
        return;
      }
      const addressParts = { line: field("address"), city: field("City"), country: field("Country") };
      save({
        ...(existing ?? { files: [], loans: [], payments: [], blocked: false }),
        id, partyId, notes: field("notes"), role, name: name.trim(), phone, email, nic: field("nic"), photo, birthday: field("birthday"),
        addressParts, address: Object.values(addressParts).filter(Boolean).join(", "),
        bank: hasBank ? bank : undefined,
      });
    }}>
      <div className="mx-auto grid w-full max-w-sm grid-cols-2 gap-2">
        {partyTypes.map(item => (
          <button key={item} type="button" disabled={existing?.loans.some(l=>l.agreement && !matches(item,partyFor[l.agreement.kind]))} aria-pressed={item === role} onClick={() => setRole(item)}
            className="min-h-11 cursor-pointer rounded-full bg-field font-medium aria-pressed:bg-white aria-pressed:text-black">{item}</button>
        ))}
      </div>
      <div className="flex items-center justify-center gap-5 rounded-2xl bg-black p-4">
        <div className="[&>*]:size-16"><Avatar name={name.trim() || role} photo={photo} /></div>
        <div className="min-w-0">
          <h3 className="truncate text-lg">{name.trim() || "Full name"}</h3>
          <p className="text-xs">ID · {id}</p>
          <p className="mt-1 text-xs">{phone}</p>
        </div>
        <span aria-label={existing?.blocked ? "Blocked" : "Active"} role="img"
          className={`mt-2 size-3 shrink-0 self-start rounded-full ${existing?.blocked ? "bg-red-500" : "bg-green-500"}`} />
      </div>
      <div className="flex items-center gap-4 px-3">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-xl bg-white text-xl text-black">↥</span>
        <div>
          <strong>Profile photo</strong>
          <p className="text-xs text-muted">PNG or JPG, up to 5 MB. A square image works best.</p>
          <input ref={photoInput} hidden type="file" accept="image/png,image/jpeg" onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) loadPhoto(file);
          }} />
          <button type="button" className="min-h-8 cursor-pointer text-sky-300 hover:underline"
            onClick={() => photoInput.current?.click()}>{busy ? "Loading…" : photo ? "Change image" : "Choose image"}</button>
        </div>
      </div>
      <InputField label="Name" required pattern=".*\S.*" maxLength={80} placeholder="Full name" value={name} onChange={event => setName(event.target.value)} />
      <InputField label="NIC / Passport / Driving License" defaultValue={existing?.nic} required={!existing} name="nic" pattern=".*\S.*" placeholder="Identification number" />
      <InputField label="Email / Username" defaultValue={existing?.email} required={!existing} name="email" pattern=".*\S.*" placeholder="Email or username" />
      {existing && <div>
        <h3>Date of birth</h3>
        {hasBirthday ? <DatePicker name="birthday" label="Date of birth" min="1900-01-01" max={asOf} defaultValue={existing.birthday || asOf} />
          : <button type="button" className="dash-chip" onClick={() => setHasBirthday(true)}>Add date of birth</button>}
      </div>}
      <div className="grid gap-2">
        <InputField label="Address" defaultValue={existing?.addressParts?.line ?? existing?.address} required={!existing} name="address" pattern=".*\S.*" placeholder="Address Line 1" />
        <AccountChoice label="City" defaultValue={existing?.addressParts?.city} items={cities} />
        <AccountChoice label="Country" defaultValue={existing ? existing.addressParts?.country : "Sri Lanka"} items={["Sri Lanka", "India", "Maldives", "Australia", "United Kingdom"]} />
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-2">Bank Details</legend>
        <AccountChoice label="Bank" defaultValue={existing?.bank?.name} items={banks} />
        <InputField hideLabel label="Branch" name="branch" defaultValue={existing?.bank?.branch} placeholder="Branch" />
        <InputField hideLabel label="Account Number" name="account" defaultValue={existing?.bank?.account} inputMode="numeric" placeholder="Account Number" />
      </fieldset>
      <fieldset>
        <legend className="mb-2">Phone Number</legend>
        <div className="grid grid-cols-[4.5rem_1fr] gap-2">
          <span className="grid place-items-center rounded-2xl bg-field text-muted">+94</span>
          <InputField hideLabel label="Phone number after +94" type="tel" required maxLength={15} placeholder="Mobile number"
            value={number} onChange={event => setNumber(event.target.value)} />
        </div>
      </fieldset>
      <InputField label="Notes (optional)" name="notes" defaultValue={existing?.notes} />
      {error && <p role="alert" className="text-red-300">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="min-h-12 cursor-pointer rounded-full bg-field" onClick={clear}>{existing ? "Reset" : "Clear"}</button>
        <button type="submit" disabled={busy} className="min-h-12 cursor-pointer rounded-full bg-white font-medium text-black disabled:opacity-50">{existing ? "Save Changes" : "Create"}</button>
      </div>
    </form>
  );
}
