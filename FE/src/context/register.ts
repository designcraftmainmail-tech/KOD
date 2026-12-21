import { samples, movement, paymentHistory } from "../data/journal";
import { sampleAssets } from "../data/assets";
import { createContext, useContext, useState } from "react";
import { accounts, agreements, parties, project } from "../data/register";
import { balances, type Person } from "../data/borrowers";

export function useRegisterState() {
  const [journal,setJournal]=useState(samples);
  const [assets,setAssets]=useState(sampleAssets);
  const [base,setLedger]=useState(accounts);
  const ledger=base.map(a=>({...a,movement:movement(journal,a.id)}));
  const [contracts,setContracts] = useState(agreements);
  const [profiles,setPeople] = useState<Person[]>(()=>parties.map(p=>({
    ...p, nic:"", birthday:"", blocked:false, files:[], loans:[], payments:[],
  })));
  const people = profiles.map(p=>{
    const loans = contracts.filter(a=>a.partyId===p.partyId).map(a=>project(a,p));
    const payments=contracts.filter(a=>a.partyId===p.partyId).flatMap(a=>paymentHistory(journal,a));
    return {...p,payments,loans:balances({...p,payments,loans},"2026-12")};
  });
  return {journal,setJournal,assets,setAssets,ledger,setLedger,contracts,setContracts,people,setPeople};
}
export const Register = createContext<ReturnType<typeof useRegisterState> | null>(null);
export function useRegister(){
  const state=useContext(Register);
  if(!state) throw new Error("Missing demo register");
  return state;
}
