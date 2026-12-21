import { type Entry, movement, paymentHistory } from "../data/journal";
import type { Asset } from "../data/assets";
import { createContext, useContext, useState } from "react";
import { type Account, type Agreement, asOf, project } from "../data/register";
import { balances, type Person } from "../data/borrowers";

export function useRegisterState() {
  const [journal,setJournal]=useState<Entry[]>([]);
  const [assets,setAssets]=useState<Asset[]>([]);
  const [base,setLedger]=useState<Account[]>([]);
  const ledger=base.map(a=>({...a,movement:movement(journal,a.id)}));
  const [contracts,setContracts] = useState<Agreement[]>([]);
  const [profiles,setPeople] = useState<Person[]>([]);
  const people = profiles.map(p=>{
    const loans = contracts.filter(a=>a.partyId===p.partyId).map(a=>project(a,p));
    const payments=contracts.filter(a=>a.partyId===p.partyId).flatMap(a=>paymentHistory(journal,a));
    return {...p,payments,loans:balances({...p,payments,loans},asOf.slice(0,7))};
  });
  return {journal,setJournal,assets,setAssets,ledger,setLedger,contracts,setContracts,people,setPeople};
}
export const Register = createContext<ReturnType<typeof useRegisterState> | null>(null);
export function useRegister(){
  const state=useContext(Register);
  if(!state) throw new Error("Missing register");
  return state;
}
