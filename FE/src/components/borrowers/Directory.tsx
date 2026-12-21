import { partyTypes, type PartyType } from "../../data/borrowers";
import type { Person } from "../../data/borrowers";

import InputField from "../InputField";

export function Avatar({ name, photo }: { name: string; photo?: string }) {
  if (photo) return <img src={photo} alt="" className="size-11 shrink-0 rounded-full object-cover" />;
  return <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-sky-900 text-sm font-semibold text-white">
    {name.split(/\s+/).slice(0, 2).map(word => word[0]).join("")}
  </span>;
}

type Props = {
  list: Person[];
  active?: Person;
  role: PartyType;
  search: string;
  onSearch: (value: string) => void;
  onRole: (role: PartyType) => void;
  onPick: (id: string) => void;
};

export default function Directory({ list, active, role, search, onSearch, onRole, onPick }: Props) {
  return (
    <section aria-label="User directory" className="rounded-2xl bg-white p-3 text-black">
      <div className="grid grid-cols-2 gap-2">
        {partyTypes.map(item => (
          <button key={item} type="button" aria-pressed={role === item} onClick={() => onRole(item)}
            className="cursor-pointer rounded-full bg-neutral-200 px-4 py-2 aria-pressed:bg-field aria-pressed:text-white">{item}</button>
        ))}
      </div>
      <div className="my-4 w-full">
        <InputField label="Search directory" hideLabel type="search" placeholder="Search by name or ID"
          value={search} onChange={event => onSearch(event.target.value)}
          className="h-9 rounded-full border-neutral-500 bg-white text-xs text-black placeholder:text-neutral-600 focus:border-black sm:text-xs [color-scheme:light]" />
      </div>
      <div className="mb-2 flex justify-between px-2 text-xs font-medium"><span>Name &amp; code</span><span>Party Type</span></div>
      <div className="directory-list grid max-h-72 gap-2 overflow-y-auto">
        {list.map(person => (
          <button type="button" key={person.id} onClick={() => onPick(person.id)} aria-pressed={active?.id === person.id}
            className="flex cursor-pointer items-center gap-2 rounded-xl p-2 text-left hover:bg-neutral-100 aria-pressed:bg-black aria-pressed:text-white">
            <Avatar name={person.name} photo={person.photo} />
            <span className="min-w-0 flex-1">
              <strong className="block truncate">{person.name}</strong>
              <small className="block">{person.id}</small>
              <small className="block truncate">{person.phone}</small>
            </span>
            <small>{person.role}</small><span className={`size-2 shrink-0 rounded-full ${person.blocked ? "bg-red-500" : person.loans.some(loan => loan.status === "Overdue") ? "bg-amber-500" : "bg-green-600"}`}>
              <span className="sr-only">{person.blocked ? "Blocked" : person.loans.some(loan => loan.status === "Overdue") ? "Overdue" : "Active"}</span>
            </span>
          </button>
        ))}
        {!list.length && <p className="py-6 text-center">No matching profiles</p>}
      </div>
    </section>
  );
}
