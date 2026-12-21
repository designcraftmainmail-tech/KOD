import { asOf } from "../../data/register";
import { useEffect, useRef, useState } from "react";
import type { Person } from "../../data/borrowers";
import InputField from "../InputField";
import DrawerHeader from "../DrawerHeader";
import DatePicker from "../DatePicker";

type Props = { person: Person; save: (person: Person) => void; close: () => void };

export default function PersonDrawer({ person, save, close }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [hasBirthday, setHasBirthday] = useState(Boolean(person.birthday));
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog className="payment-drawer" ref={ref} onClose={close} aria-labelledby="person-heading">
      <form className="grid gap-5" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const field = (name: string) => String(data.get(name)).trim();
        save({ ...person, name: field("name"), phone: field("phone"), email: field("email"),
          notes:field("notes"),address: field("address"), nic: field("nic"), birthday: hasBirthday ? field("birthday") : "" });
        ref.current?.close();
      }}>
        <DrawerHeader id="person-heading" title="Edit Personal Details" onClose={() => ref.current?.close()} />
        <InputField name="name" label="Full name" required pattern=".*\S.*" maxLength={80} defaultValue={person.name} />
        <InputField name="phone" label="Phone" type="tel" required pattern=".*[0-9].*" maxLength={24} defaultValue={person.phone} />
        <InputField name="email" label="Email / Username" required pattern=".*\S.*" defaultValue={person.email} />
        <InputField name="nic" label="NIC" pattern=".*\S.*" defaultValue={person.nic} />
        <div>
          <h3>Date of birth</h3>
          {hasBirthday ? <DatePicker name="birthday" label="Date of birth" min="1900-01-01" max={asOf} defaultValue={person.birthday || asOf} />
            : <button type="button" className="dash-chip" onClick={() => setHasBirthday(true)}>Add date of birth</button>}
        </div>
        <InputField name="address" label="Address" required pattern=".*\S.*" defaultValue={person.address} />
        <InputField name="notes" label="Notes (optional)" defaultValue={person.notes}/>
        <div className="flex justify-end gap-3">
          <button type="button" className="dash-chip" onClick={() => ref.current?.close()}>Cancel</button>
          <button className="cursor-pointer rounded-full bg-white px-5 py-3 text-black">Save Details</button>
        </div>
      </form>
    </dialog>
  );
}
