import { CountUp } from "./DashboardEntrance";

export default function Amount({ value }: { value: number }) {
  return (
    <div className="font-normal tracking-tight text-white">
      <span className="text-[.6em]">LKR</span>{" "}
      <span className="whitespace-nowrap">
        <CountUp value={value} money />
      </span>
    </div>
  );
}
