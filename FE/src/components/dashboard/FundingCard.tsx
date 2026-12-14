import NavIcon from "../NavIcon";
import { funding } from "../../data/dashboard";
import { CountUp } from "./DashboardEntrance";
import Amount from "./Amount";

export default function FundingCard({ data = funding }: { data?: typeof funding }) {
  return (
    <article className="dash-panel small-stat">
      <div className="flex items-center justify-between">
        <div>
          <div className="mb-2 text-sky-500"><NavIcon name="borrowers" /></div>
          <h2>Sponsor Fundings</h2>
        </div>
        <span className="grid size-[3em] place-items-center rounded-full bg-field"><CountUp value={data.sponsors} /></span>
      </div>
      <div className="text-[1.85em]"><Amount value={data.total} /></div>
    </article>
  );
}
