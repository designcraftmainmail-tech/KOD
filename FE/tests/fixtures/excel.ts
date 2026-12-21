import type { Person } from "../../src/data/borrowers.ts";
import type { Account, Agreement } from "../../src/data/register.ts";
import type { Entry } from "../../src/data/journal.ts";
import { marketValue, type Asset } from "../../src/data/assets.ts";

export const cutoff = "2026-12-19";
// Workbook examples, with confirmed activity through the sample cutoff. Money in cents.
export const accounts: Account[] = [
  {"id": 1, "name": "Cash desk", "kind": "Cash", "openingOn": "2026-11-01", "opening": 8000000, "active": true, "movement": 0},
  {"id": 2, "name": "Operating bank account", "kind": "Bank", "openingOn": "2026-11-01", "opening": 120000000, "active": true, "movement": 0},
  {"id": 3, "name": "Collections bank account", "kind": "Bank", "openingOn": "2026-11-01", "opening": 5000000, "active": true, "movement": 0},
  {"id": 4, "name": "Clearing ledger", "kind": "Ledger", "openingOn": "2026-11-01", "opening": 0, "active": true, "movement": 0},
  {"id": 5, "name": "Old cash desk", "kind": "Cash", "openingOn": "2026-11-01", "opening": 0, "active": false, "movement": 0},
];
export const agreements: Agreement[] = [
  {"key": 1, "code": "SP-001", "partyId": 2, "kind": "Sponsor", "product": "Sponsor funding", "funding": 0, "start": "2026-10-25", "principal": 50000000, "bp": 1200, "method": "Flat", "months": 2, "openingOn": "2026-11-01", "opening": 50000000, "notes": "Two monthly returns", "dues": [{"agreementId": 1, "sequence": 1, "date": "2026-11-25", "principal": 0, "interest": 500000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 1, "sequence": 2, "date": "2026-12-25", "principal": 50000000, "interest": 500000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 2, "code": "BK-001", "partyId": 4, "kind": "Borrowing", "product": "Bank term loan", "funding": 0, "start": "2026-11-12", "principal": 30000000, "bp": 1200, "method": "Reducing", "months": 2, "openingOn": "", "opening": 0, "notes": "Equal principal payments", "dues": [{"agreementId": 2, "sequence": 1, "date": "2026-12-12", "principal": 15000000, "interest": 300000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 2, "sequence": 2, "date": "2027-01-12", "principal": 15000000, "interest": 150000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 3, "code": "LN-001", "partyId": 1, "kind": "Loan", "product": "Personal loan", "funding": 1, "start": "2026-11-19", "principal": 12000000, "bp": 1200, "method": "Flat", "months": 3, "openingOn": "", "opening": 0, "notes": "Monthly collection", "dues": [{"agreementId": 3, "sequence": 1, "date": "2026-12-19", "principal": 4000000, "interest": 120000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 3, "sequence": 2, "date": "2027-01-19", "principal": 4000000, "interest": 120000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 3, "sequence": 3, "date": "2027-02-19", "principal": 4000000, "interest": 120000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 4, "code": "LN-002", "partyId": 3, "kind": "Loan", "product": "Business loan", "funding": 1, "start": "2026-11-10", "principal": 15000000, "bp": 1200, "method": "Reducing", "months": 3, "openingOn": "", "opening": 0, "notes": "Interest on unpaid principal", "dues": [{"agreementId": 4, "sequence": 1, "date": "2026-12-10", "principal": 5000000, "interest": 150000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 4, "sequence": 2, "date": "2027-01-10", "principal": 5000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 4, "sequence": 3, "date": "2027-02-10", "principal": 5000000, "interest": 50000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 5, "code": "LN-003", "partyId": 6, "kind": "Loan", "product": "Education loan", "funding": 0, "start": "2026-11-07", "principal": 5000000, "bp": 1200, "method": "Flat", "months": 1, "openingOn": "", "opening": 0, "notes": "Single installment", "dues": [{"agreementId": 5, "sequence": 1, "date": "2026-12-07", "principal": 5000000, "interest": 50000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 6, "code": "LS-001", "partyId": 1, "kind": "Lease", "product": "Equipment lease", "funding": 0, "start": "2026-11-12", "principal": 6000000, "bp": null, "method": "Manual", "months": 3, "openingOn": "", "opening": 0, "notes": "Signed schedule with service fees", "dues": [{"agreementId": 6, "sequence": 1, "date": "2026-12-12", "principal": 2000000, "interest": 450000, "fee": 50000, "paid": 0, "principalPaid": 0}, {"agreementId": 6, "sequence": 2, "date": "2027-01-12", "principal": 2000000, "interest": 450000, "fee": 50000, "paid": 0, "principalPaid": 0}, {"agreementId": 6, "sequence": 3, "date": "2027-02-12", "principal": 2000000, "interest": 450000, "fee": 50000, "paid": 0, "principalPaid": 0}]},
  {"key": 7, "code": "IN-001", "partyId": 5, "kind": "Investment", "product": "Short-term investment", "funding": 0, "start": "2026-11-05", "principal": 5000000, "bp": 1200, "method": "Flat", "months": 1, "openingOn": "", "opening": 0, "notes": "Collected at maturity", "dues": [{"agreementId": 7, "sequence": 1, "date": "2026-12-05", "principal": 5000000, "interest": 50000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 8, "code": "IN-002", "partyId": 5, "kind": "Investment", "product": "Long-term investment", "funding": 0, "start": "2025-06-15", "principal": 10000000, "bp": null, "method": "Manual", "months": 24, "openingOn": "2026-11-01", "opening": 6000000, "notes": "Remaining capital only", "dues": [{"agreementId": 8, "sequence": 1, "date": "2027-06-15", "principal": 6000000, "interest": 600000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 9, "code": "SP-002", "partyId": 3, "kind": "Sponsor", "product": "Sponsor funding", "funding": 0, "start": "2026-11-28", "principal": 6000000, "bp": 1000, "method": "Flat", "months": 1, "openingOn": "", "opening": 0, "notes": "One return at maturity", "dues": [{"agreementId": 9, "sequence": 1, "date": "2026-12-28", "principal": 6000000, "interest": 50000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 10, "code": "BK-002", "partyId": 4, "kind": "Borrowing", "product": "Gold loan", "funding": 0, "start": "2026-07-01", "principal": 3000000, "bp": null, "method": "Manual", "months": 6, "openingOn": "2026-11-01", "opening": 3000000, "notes": "Existing debt at cutover", "dues": [{"agreementId": 10, "sequence": 1, "date": "2027-01-01", "principal": 3000000, "interest": 150000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 11, "code": "BK-003", "partyId": 4, "kind": "Borrowing", "product": "Youth loan", "funding": 0, "start": "2026-07-01", "principal": 2000000, "bp": null, "method": "Manual", "months": 6, "openingOn": "2026-11-01", "opening": 2000000, "notes": "Existing debt at cutover", "dues": [{"agreementId": 11, "sequence": 1, "date": "2027-01-01", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 12, "code": "BK-004", "partyId": 4, "kind": "Borrowing", "product": "FD-backed loan", "funding": 0, "start": "2026-07-01", "principal": 4000000, "bp": null, "method": "Manual", "months": 6, "openingOn": "2026-11-01", "opening": 4000000, "notes": "Existing debt at cutover", "dues": [{"agreementId": 12, "sequence": 1, "date": "2027-01-01", "principal": 4000000, "interest": 200000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 13, "code": "LN-004", "partyId": 7, "kind": "Loan", "product": "Personal loan", "funding": 0, "start": "2026-07-15", "principal": 10000000, "bp": 1200, "method": "Flat", "months": 5, "openingOn": "2026-11-01", "opening": 10000000, "notes": "Includes overdue installments", "dues": [{"agreementId": 13, "sequence": 1, "date": "2026-08-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 13, "sequence": 2, "date": "2026-09-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 13, "sequence": 3, "date": "2026-10-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 13, "sequence": 4, "date": "2026-11-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 13, "sequence": 5, "date": "2026-12-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}]},
];
export const parties: Pick<Person,"partyId"|"id"|"name"|"role"|"phone"|"email"|"address"|"notes">[] = [
  {"partyId": 1, "id": "P-001", "name": "Nila Perera", "role": "Borrower", "phone": "0000000001", "email": "contact1@example.invalid", "address": "Kandy", "notes": "Personal loan and lease"},
  {"partyId": 2, "id": "P-002", "name": "Sahan Dias", "role": "Sponsor", "phone": "0000000002", "email": "contact2@example.invalid", "address": "Galle", "notes": "Funds personal and business loans"},
  {"partyId": 3, "id": "P-003", "name": "Mali Silva", "role": "Both", "phone": "0000000003", "email": "contact3@example.invalid", "address": "Colombo", "notes": "Business borrower and sponsor"},
  {"partyId": 4, "id": "P-004", "name": "Harbour Demo Bank", "role": "Lender", "phone": "0000000004", "email": "contact4@example.invalid", "address": "Matara", "notes": "Provides credit to KOD"},
  {"partyId": 5, "id": "P-005", "name": "Dawn Demo Finance", "role": "Issuer", "phone": "0000000005", "email": "contact5@example.invalid", "address": "Jaffna", "notes": "Investment counterparty"},
  {"partyId": 6, "id": "P-006", "name": "Ilan Deen", "role": "Borrower", "phone": "0000000006", "email": "contact6@example.invalid", "address": "Negombo", "notes": "Education loan settled"},
  {"partyId": 7, "id": "P-007", "name": "Tara Fernando", "role": "Borrower", "phone": "0000000007", "email": "contact7@example.invalid", "address": "Kurunegala", "notes": "Existing loan at cutover"},
];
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

const holdings: Omit<Asset,"amount">[] = [
  {
    "id": "1",
    "code": "AS-001",
    "category": "Stocks",
    "name": "Dawn Foods",
    "date": "2026-12-19",
    "position": "120.0 shares",
    "detail": "DWN.X",
    "quantity": 120.0,
    "unitCost": 100.0,
    "unitPrice": 112.5,
    "ticker": "DWN.X",
    "shares": 120.0
  },
  {
    "id": "2",
    "code": "AS-002",
    "category": "Bonds",
    "name": "Harbour bond",
    "date": "2026-12-19",
    "position": "10.0 units",
    "detail": "HBR27",
    "quantity": 10.0,
    "unitCost": 980.0,
    "unitPrice": 1000.0,
    "ticker": "HBR27",
    "start": "2026-01-01",
    "maturity": "2027-01-01"
  },
  {
    "id": "3",
    "code": "AS-003",
    "category": "Gold",
    "name": "Gold 24K",
    "date": "2026-12-19",
    "position": "12.5 g",
    "detail": "24K",
    "quantity": 12.5,
    "unitCost": 23500.0,
    "unitPrice": 25000.0,
    "gold": {
      "weight": "12.5",
      "cost": "23500.0",
      "purity": "24K"
    }
  },
  {
    "id": "4",
    "code": "AS-004",
    "category": "Gold",
    "name": "Gold 22K",
    "date": "2026-12-19",
    "position": "8.25 g",
    "detail": "22K",
    "quantity": 8.25,
    "unitCost": 21100.0,
    "unitPrice": 22400.0,
    "gold": {
      "weight": "8.25",
      "cost": "21100.0",
      "purity": "22K"
    }
  },
  {
    "id": "5",
    "code": "AS-005",
    "category": "Gold",
    "name": "Gold 18K",
    "date": "2026-12-19",
    "position": "4.75 g",
    "detail": "18K",
    "quantity": 4.75,
    "unitCost": 18000.0,
    "unitPrice": 17200.0,
    "gold": {
      "weight": "4.75",
      "cost": "18000.0",
      "purity": "18K"
    }
  },
  {
    "id": "6",
    "code": "AS-006",
    "category": "Savings",
    "name": "Reserve savings",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "0072",
    "balance": 125000.0,
    "rate": 4.5,
    "savings": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "0072",
      "rate": 4.5
    }
  },
  {
    "id": "7",
    "code": "AS-007",
    "category": "FD",
    "name": "December deposit",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "At maturity",
    "balance": 200000.0,
    "rate": 9.25,
    "start": "2025-12-30",
    "maturity": "2026-12-30",
    "deposit": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "0184",
      "interest": 9.25,
      "start": "2025-12-30",
      "maturity": "2026-12-30",
      "basis": "Year",
      "rateType": "Fixed Rate",
      "payment": "At maturity"
    }
  },
  {
    "id": "8",
    "code": "AS-008",
    "category": "FD",
    "name": "Monthly deposit",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "Monthly",
    "balance": 150000.0,
    "rate": 8.55,
    "start": "2026-04-30",
    "maturity": "2027-04-30",
    "deposit": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "0029",
      "interest": 8.55,
      "start": "2026-04-30",
      "maturity": "2027-04-30",
      "basis": "Year",
      "rateType": "Fixed Rate",
      "payment": "Monthly"
    }
  },
  {
    "id": "9",
    "code": "AS-009",
    "category": "FD",
    "name": "Quarterly deposit",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "Quarterly",
    "balance": 250000.0,
    "rate": 9.0,
    "start": "2026-05-31",
    "maturity": "2027-05-31",
    "deposit": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "9234",
      "interest": 9.0,
      "start": "2026-05-31",
      "maturity": "2027-05-31",
      "basis": "Year",
      "rateType": "Fixed Rate",
      "payment": "Quarterly"
    }
  },
  {
    "id": "10",
    "code": "AS-010",
    "category": "FD",
    "name": "Annual deposit",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "Annually",
    "balance": 300000.0,
    "rate": 10.25,
    "start": "2026-06-30",
    "maturity": "2028-06-30",
    "deposit": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "4700",
      "interest": 10.25,
      "start": "2026-06-30",
      "maturity": "2028-06-30",
      "basis": "Year",
      "rateType": "Fixed Rate",
      "payment": "Annually"
    }
  }
];
export const sampleAssets:Asset[]=holdings.map(a=>({
  ...a,amount:a.balance??marketValue(a.quantity??0,a.unitPrice??0),
}));

