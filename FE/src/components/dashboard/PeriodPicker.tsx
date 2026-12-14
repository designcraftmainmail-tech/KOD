import { periods, type Period } from "../../data/dashboard";
import Dropdown from "../Dropdown";

const options = periods.map(period => ({ value: period, label: period }));

type Props = { title: string; value: Period; onChange: (period: Period) => void };

export default function PeriodPicker({ title, value, onChange }: Props) {
  return (
    <Dropdown
      label={title + " period"}
      options={options}
      value={value}
      onChange={onChange}
    />
  );
}
