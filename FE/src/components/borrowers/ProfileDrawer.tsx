import { useEffect, useRef, useState } from "react";
import type { Person } from "../../data/borrowers";
import DrawerHeader from "../DrawerHeader";
import PersonDetails from "./PersonDetails";
import PersonDrawer from "./PersonDrawer";

type Props = {
  person: Person;
  month: string;
  update: (person: Person) => void;
  close: () => void;
};

export default function ProfileDrawer({ person, month, update, close }: Props) {
  const panel = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => { panel.current?.showModal(); }, []);

  return (
    <dialog ref={panel} className="payment-drawer directory-profile" aria-labelledby="directory-heading"
      onClose={event => { if (event.target === event.currentTarget) close(); }}>
      <DrawerHeader id="directory-heading" title={person.role + " profile"} onClose={() => panel.current?.close()} />
      <PersonDetails person={person} month={month} update={update} edit={() => setEditing(true)} />
      {editing && <PersonDrawer person={person} save={update} close={() => setEditing(false)} />}
    </dialog>
  );
}
