import { useRegister } from "../../context/register";
import { matches, type PartyType } from "../../data/borrowers";
import { useState } from "react";
import { Link } from "react-router";
import { type Person } from "../../data/borrowers";
import CreateAccountDrawer from "../../components/borrowers/CreateAccountDrawer";
import { useToast } from "../../context/useToast";

import { months } from "../../data/payments";
import Dropdown from "../../components/Dropdown";
import Directory from "../../components/borrowers/Directory";
import PersonDetails from "../../components/borrowers/PersonDetails";
import "../dashboard/dashboard.css";
import "../payments/payments.css";
import "./borrowers.css";

export default function BorrowersSection() {
  const {people,setPeople} = useRegister();
  const [role, setRole] = useState<PartyType>("Borrower");
  const [month, setMonth] = useState(months[0].value);
  const [search, setSearch] = useState("");
  const [id, setId] = useState("");
  const [editor, setEditor] = useState<Person | null>(null);
  const [creating, setCreating] = useState(false);
  const toast = useToast();
  const list = people.filter(person => matches(person.role,role) &&
    (person.name + " " + person.id + " " + person.phone).toLowerCase().includes(search.trim().toLowerCase()));
  const active = list.find(person => person.id === id) ?? list[0];

  function update(person: Person) {
    setPeople(previous => previous.map(item => item.id === person.id ? person : item));
  }

  return (
    <section className="people mx-auto max-w-[100rem]">
      <div className="mb-5 print:hidden">
        <div className="flex justify-center gap-4 py-3">
          <Link to="/dashboard" className="text-muted hover:text-white">Workspace</Link>
          <span>/</span><strong>Borrowers</strong>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <Dropdown label="Statement month" options={months.slice(0, 12)} value={month} onChange={setMonth} />
          <button className="cursor-pointer rounded-full bg-white px-4 py-2 text-black" onClick={() => setCreating(true)}>+ New Party</button>
        </div>
      </div>
      <div className="people-layout">
        <aside>
          <div className="mb-5 grid grid-cols-2 gap-4">
            {(["Borrower", "Sponsor"] as const).map(type => {
              const group = people.filter(person => matches(person.role,type));
              return (
                <article className="dash-panel small-stat" key={type}>
                  <span className="text-xl text-sky-200" aria-hidden="true">✱</span>
                  <h2>{type}s</h2>
                  <p><strong className="text-xl">{group.filter(person => !person.blocked).length}</strong> / {group.length} active</p>
                </article>
              );
            })}
          </div>
          <Directory key={people.length} list={list} active={active} role={role} search={search} onSearch={setSearch}
            onPick={setId} onRole={type => { setRole(type); setId(""); setSearch(""); }} />
        </aside>
        {active && <PersonDetails person={active} month={month} update={update} edit={() => setEditor(active)} />}
      </div>
      {creating && <CreateAccountDrawer people={people} initialRole={role} close={() => setCreating(false)} save={person => {
        setPeople(previous => [person, ...previous]);
        setId(person.id);
        setRole(person.role);
        setSearch("");
        toast("success", "Demo profile created for " + person.name);
      }} />}
      {editor && <CreateAccountDrawer people={people} initialRole={editor.role} existing={editor} close={() => setEditor(null)} save={person => {
        update(person);
        setRole(person.role);
        setId(person.id);
        setSearch("");
        toast("success", "Profile updated for " + person.name);
      }} />}
    </section>
  );
}
