import { Link } from "react-router";

export default function PanelHeading({ title, to }: { title: string; to?: string }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-[1.3em] font-light">{title}</h2>
      {to && <Link className="dash-arrow" to={to} aria-label={"Open " + to.slice(1)}>↗</Link>}
    </div>
  );
}
