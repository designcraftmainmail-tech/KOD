import type { Agreement, Due } from "./register";

export const types = ["Disburse","Repay","Fund","Payout","Expense","Income","Transfer","Asset Buy","Asset Sell","Asset Income"] as const;
export const statuses = ["Pending","Confirmed","Returned","Cancelled"] as const;
export const methods = ["Cash","Bank","Cheque"] as const;
export type Entry = {
  id:string; receiptNo:string; date:string; kind:typeof types[number];
  account:number; destination:number; agreementId:number; sequence:number; assetId:string;
  cents:number; interest:number; fees:number; category:string; method:typeof methods[number];
  reference:string; status:typeof statuses[number]; reversalOf:string; recordedBy:string;
  confirmedBy:string; createdAt:string; memo:string; receipt?:File;
};
export function signed(p:Entry){
  const incoming=["Repay","Fund","Income","Asset Sell","Asset Income"].includes(p.kind);
  return p.cents*(incoming?1:-1)*(p.reversalOf?-1:1);
}

export function movement(rows:Entry[],account?:number){
  return rows.reduce((sum,p)=>{
    if(p.status!=="Confirmed") return sum;
    if(account===undefined) return sum+(p.kind==="Transfer"?0:signed(p));
    return sum+(p.account===account?signed(p):p.destination===account?-signed(p):0);
  },0);
}

export function remaining(rows:Entry[],d:Due){
  let {principal,interest,fee}=d;
  for(const p of rows){
    if(p.status!=="Confirmed"||p.agreementId!==d.agreementId||p.sequence!==d.sequence) continue;
    const sign=p.reversalOf?-1:1;
    principal-=sign*(p.cents-p.interest-p.fees);
    interest-=sign*p.interest;
    fee-=sign*p.fees;
  }
  return {principal,interest,fee};
}

export function paymentHistory(rows:Entry[],a:Agreement){
  return rows.filter(p=>p.status==="Confirmed" && p.agreementId===a.key && p.sequence).map(p=>{
    const scale=p.reversalOf?-100:100;
    return {id:p.receiptNo,loanId:a.code,sequence:p.sequence,date:p.date,
      amount:p.cents/scale,principal:(p.cents-p.interest-p.fees)/scale};
  });
}

export function validateEntry(p:Entry,rows:Entry[],contract?:Agreement){
  if(!p.receiptNo || rows.some(r=>r.id!==p.id && r.receiptNo.toLowerCase()===p.receiptNo.toLowerCase()))return "Enter a unique receipt number.";
  if(rows.some(r=>r.id===p.id && r.status!=="Pending"))return "Only pending payments can be edited.";
  if(p.kind==="Transfer" && (!p.destination||p.account===p.destination))return "Choose a different destination account.";
  if(!p.account || !p.date || !Number.isSafeInteger(p.cents)||p.cents<=0)return "Check the account, date and amount.";
  if(p.method!=="Cash"&&!p.reference)return "Enter the bank or cheque reference.";
  if(p.status==="Returned" && p.method!=="Cheque")return "Only cheques can be marked returned.";
  if(p.reversalOf){
    const original=rows.find(r=>r.id===p.reversalOf);
    if(!original||original.status!=="Confirmed"||original.reversalOf||!p.memo||p.date<original.date||
      rows.some(r=>r.reversalOf===original.id && r.status==="Confirmed"))return "Check the original receipt, date and reversal reason.";
    if(p.status!=="Confirmed" || p.kind!==original.kind || p.cents!==original.cents ||
      p.account!==original.account || p.destination!==original.destination || p.assetId!==original.assetId ||
      p.interest!==original.interest || p.fees!==original.fees || p.sequence!==original.sequence ||
      p.agreementId!==original.agreementId)return "Reverse the original payment in full.";
    return;
  }
  if(p.kind.startsWith("Asset")&&!p.assetId)return "Choose an asset.";
  if(["Income","Expense"].includes(p.kind)&&!p.category.trim())return "Enter a category.";
  if(["Fund","Disburse","Repay","Payout"].includes(p.kind)&&(!p.agreementId||contract?.key!==p.agreementId))return "Choose an agreement.";
  if(p.agreementId && (!contract||p.date<(contract.openingOn||contract.start)))return "Check the agreement and its start date.";
  if(p.kind==="Repay"||p.kind==="Payout"){
    const due=contract?.dues.find(d=>d.sequence===p.sequence);
    if(!due)return "Choose an installment.";
    const left=remaining(rows,due);
    const principal=p.cents-p.interest-p.fees;
    if(principal<0||principal>left.principal||p.interest<0||p.interest>left.interest||p.fees<0||p.fees>left.fee)
      return "Check the principal, interest and fees against the outstanding amounts.";
  }
}
