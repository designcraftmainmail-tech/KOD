import type { Agreement } from "./register";

export type Profile = "Borrower" | "Sponsor";
export const money = (amount: number) => "LKR " + amount.toLocaleString("en-US");

export type Loan = {
  id: string;
  agreement?: Agreement;
  name: string;
  phone: string;
  type: string;
  principal: number;
  paid: number;
  payment: number;
  months: number;
  percent: number;
  rate: string;
  method: string;
  issued: string;
  issueDate: Date;
  due: string;
  dueDate: Date;
  status: string;
  settlement?: { method: string; amount: number; notes: string };
};
