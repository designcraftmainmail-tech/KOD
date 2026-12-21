import type { FundingTerms } from "../../data/payments";
import Dropdown from "../Dropdown";
import InputField from "../InputField";

const units = [
  { value: "Year", label: "Year" },
  { value: "Month", label: "Month" },
] as const;
const rates = [
  { value: "Fixed Rate", label: "Fixed Rate" },
  { value: "Variable Rate", label: "Variable Rate" },
] as const;

type Props = {
  manual?: boolean;
  terms: FundingTerms;
  onChange: (terms: FundingTerms) => void;
};

export function LoanTermsFields({ terms, onChange, manual }: Props) {
  return (
      <div className="funding-terms">
        <div>
          <h3>Total Amount</h3>
          <div className="relative">
            <InputField label="Total amount in LKR" hideLabel type="number" required min="0.01" step="0.01"
              defaultValue={terms.total ? terms.total.toFixed(2) : ""} onChange={event => onChange({ ...terms, total: Number(event.target.value) })} />
            <span className="absolute top-1/2 right-1 -translate-y-1/2 text-xs">LKR</span>
          </div>
        </div>
        <div>
          <h3>{manual?"Interest entered per installment":"Interest Rate"}</h3>
          <div className="term-line">
            <InputField disabled={manual} label="Interest rate in percent" hideLabel type="number" required min="0" step="any"
              defaultValue={terms.interest || ""} onChange={event => onChange({ ...terms, interest: Number(event.target.value) })} />
            <span>% /</span>
            <Dropdown label="Interest period" options={units} value={terms.basis} onChange={basis => onChange({ ...terms, basis })} />
            <span>/</span>
            <Dropdown label="Rate type" options={rates} value={terms.rate} onChange={rate => onChange({ ...terms, rate })} />
          </div>
        </div>
        <div>
          <h3>Repayment Period</h3>
          <div className="term-line">
            <InputField label="Repayment period" hideLabel type="number" required min="1" step="1"
              defaultValue={terms.period || ""} onChange={event => onChange({ ...terms, period: Number(event.target.value) })} />
            <Dropdown label="Repayment unit" options={units} value={terms.unit} onChange={unit => onChange({ ...terms, unit })} />
          </div>
        </div>
      </div>
  );
}
