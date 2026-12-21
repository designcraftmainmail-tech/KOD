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
export const samples:Entry[] = [
  {"id": "1", "receiptNo": "RC-001", "date": "2026-11-05", "kind": "Disburse", "account": 2, "destination": 0, "agreementId": 7, "sequence": 0, "assetId": "", "cents": 5000000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3001", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Short-term placement"},
  {"id": "2", "receiptNo": "RC-002", "date": "2026-11-07", "kind": "Disburse", "account": 2, "destination": 0, "agreementId": 5, "sequence": 0, "assetId": "", "cents": 5000000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3002", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Education loan advance"},
  {"id": "3", "receiptNo": "RC-003", "date": "2026-11-10", "kind": "Disburse", "account": 2, "destination": 0, "agreementId": 4, "sequence": 0, "assetId": "", "cents": 15000000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3003", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Business loan advance"},
  {"id": "4", "receiptNo": "RC-004", "date": "2026-11-12", "kind": "Fund", "account": 2, "destination": 0, "agreementId": 2, "sequence": 0, "assetId": "", "cents": 30000000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3004", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Bank loan received"},
  {"id": "5", "receiptNo": "RC-005", "date": "2026-11-12", "kind": "Disburse", "account": 2, "destination": 0, "agreementId": 6, "sequence": 0, "assetId": "", "cents": 6000000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3005", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Lease advance"},
  {"id": "6", "receiptNo": "RC-006", "date": "2026-11-19", "kind": "Disburse", "account": 2, "destination": 0, "agreementId": 3, "sequence": 0, "assetId": "", "cents": 12000000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3006", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Personal loan advance"},
  {"id": "7", "receiptNo": "RC-007", "date": "2026-11-25", "kind": "Payout", "account": 2, "destination": 0, "agreementId": 1, "sequence": 1, "assetId": "", "cents": 500000, "interest": 500000, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3007", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Interest-only sponsor return"},
  {"id": "8", "receiptNo": "RC-008", "date": "2026-11-28", "kind": "Fund", "account": 2, "destination": 0, "agreementId": 9, "sequence": 0, "assetId": "", "cents": 6000000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3008", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Sponsor capital received"},
  {"id": "9", "receiptNo": "RC-009", "date": "2026-12-01", "kind": "Expense", "account": 2, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 1500000, "interest": 0, "fees": 0, "category": "Rent", "method": "Bank", "reference": "BT-3009", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Office rent"},
  {"id": "10", "receiptNo": "RC-010", "date": "2026-12-02", "kind": "Asset Buy", "account": 2, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "1", "cents": 1500000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3010", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Buy 150 shares at LKR 100"},
  {"id": "11", "receiptNo": "RC-011", "date": "2026-12-03", "kind": "Expense", "account": 1, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 120050, "interest": 0, "fees": 0, "category": "Office supplies", "method": "Cash", "reference": "", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Paper and ink"},
  {"id": "12", "receiptNo": "RC-012", "date": "2026-12-04", "kind": "Income", "account": 1, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 350000, "interest": 0, "fees": 0, "category": "Service fees", "method": "Cash", "reference": "", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Record search service"},
  {"id": "13", "receiptNo": "RC-013", "date": "2026-12-05", "kind": "Repay", "account": 3, "destination": 0, "agreementId": 7, "sequence": 1, "assetId": "", "cents": 5050000, "interest": 50000, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3013", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Investment matured"},
  {"id": "14", "receiptNo": "RC-014", "date": "2026-12-06", "kind": "Transfer", "account": 3, "destination": 2, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 5000000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3014", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Move collections to operations"},
  {"id": "15", "receiptNo": "RC-015", "date": "2026-12-07", "kind": "Repay", "account": 3, "destination": 0, "agreementId": 5, "sequence": 1, "assetId": "", "cents": 5050000, "interest": 50000, "fees": 0, "category": "", "method": "Cheque", "reference": "CHQ-201", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Education loan settled"},
  {"id": "16", "receiptNo": "RC-016", "date": "2026-12-08", "kind": "Expense", "account": 2, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 460000, "interest": 0, "fees": 0, "category": "Utilities", "method": "Bank", "reference": "BT-3016", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Electricity"},
  {"id": "17", "receiptNo": "RC-017", "date": "2026-12-09", "kind": "Asset Sell", "account": 2, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "1", "cents": 330000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3017", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Sell 30 shares at LKR 110"},
  {"id": "18", "receiptNo": "RC-018", "date": "2026-12-10", "kind": "Repay", "account": 3, "destination": 0, "agreementId": 4, "sequence": 1, "assetId": "", "cents": 5150000, "interest": 150000, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3018", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "First business installment"},
  {"id": "19", "receiptNo": "RC-019", "date": "2026-12-11", "kind": "Asset Income", "account": 2, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "1", "cents": 24000, "interest": 0, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3019", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Dividend on 120 shares"},
  {"id": "20", "receiptNo": "RC-020", "date": "2026-12-12", "kind": "Payout", "account": 2, "destination": 0, "agreementId": 2, "sequence": 1, "assetId": "", "cents": 15300000, "interest": 300000, "fees": 0, "category": "", "method": "Bank", "reference": "BT-3020", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Bank loan payment"},
  {"id": "21", "receiptNo": "RC-021", "date": "2026-12-12", "kind": "Repay", "account": 3, "destination": 0, "agreementId": 6, "sequence": 1, "assetId": "", "cents": 2500000, "interest": 450000, "fees": 50000, "category": "", "method": "Cheque", "reference": "CHQ-202", "status": "Returned", "reversalOf": "", "recordedBy": "3", "confirmedBy": "", "createdAt": "2026-12-19T08:25:21Z", "memo": "Cheque returned before clearance"},
  {"id": "22", "receiptNo": "RC-022", "date": "2026-12-13", "kind": "Repay", "account": 1, "destination": 0, "agreementId": 6, "sequence": 1, "assetId": "", "cents": 500000, "interest": 90000, "fees": 10000, "category": "", "method": "Cash", "reference": "", "status": "Confirmed", "reversalOf": "", "recordedBy": "3", "confirmedBy": "2", "createdAt": "2026-12-19T08:25:21Z", "memo": "Partial cash recovery for RC-021"},
  {"id": "23", "receiptNo": "RC-023", "date": "2026-12-14", "kind": "Expense", "account": 1, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 85000, "interest": 0, "fees": 0, "category": "Travel", "method": "Cash", "reference": "", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Field visit"},
  {"id": "24", "receiptNo": "RC-024", "date": "2026-12-15", "kind": "Expense", "account": 1, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 60000, "interest": 0, "fees": 0, "category": "Other", "method": "Cash", "reference": "", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Courier fee entered twice in error"},
  {"id": "25", "receiptNo": "RC-025", "date": "2026-12-16", "kind": "Expense", "account": 1, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 60000, "interest": 0, "fees": 0, "category": "Other", "method": "Cash", "reference": "", "status": "Confirmed", "reversalOf": "24", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Reverse incorrect courier fee"},
  {"id": "26", "receiptNo": "RC-026", "date": "2026-12-17", "kind": "Expense", "account": 1, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 48000, "interest": 0, "fees": 0, "category": "Other", "method": "Cash", "reference": "", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Correct courier fee"},
  {"id": "27", "receiptNo": "RC-027", "date": "2026-12-18", "kind": "Income", "account": 2, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 105000, "interest": 0, "fees": 0, "category": "Commission", "method": "Bank", "reference": "BT-3027", "status": "Cancelled", "reversalOf": "", "recordedBy": "2", "confirmedBy": "", "createdAt": "2026-12-19T08:25:21Z", "memo": "Duplicate draft cancelled"},
  {"id": "28", "receiptNo": "RC-028", "date": "2026-12-18", "kind": "Income", "account": 2, "destination": 0, "agreementId": 0, "sequence": 0, "assetId": "", "cents": 105000, "interest": 0, "fees": 0, "category": "Commission", "method": "Bank", "reference": "BT-3028", "status": "Confirmed", "reversalOf": "", "recordedBy": "2", "confirmedBy": "1", "createdAt": "2026-12-19T08:25:21Z", "memo": "Referral commission"},
  {"id": "29", "receiptNo": "RC-029", "date": "2026-12-19", "kind": "Repay", "account": 3, "destination": 0, "agreementId": 3, "sequence": 1, "assetId": "", "cents": 4120000, "interest": 120000, "fees": 0, "category": "", "method": "Cheque", "reference": "CHQ-203", "status": "Pending", "reversalOf": "", "recordedBy": "3", "confirmedBy": "", "createdAt": "2026-12-19T08:25:21Z", "memo": "Awaiting cheque clearance"},
];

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
