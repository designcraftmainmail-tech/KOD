import { useContext, useRef, useState } from "react";
import { portfolio } from "../../data/dashboard";
import { CountUp, DashboardProgress } from "./DashboardEntrance";
import PanelHeading from "./PanelHeading";

const colors = {
  Stocks: "text-sky-400",
  Bonds: "text-violet-400",
  Gold: "text-amber-300",
  Savings: "text-emerald-400",
  FD: "text-teal-300",
  "Savings AC": "text-sky-400",
  Unallocated: "text-slate-400",
};

type Holding = readonly [keyof typeof colors, number];

function makeChart(holdings: readonly Holding[]) {
  const total = holdings.reduce((sum, [, amount]) => sum + amount, 0);
  let offset = 0;
  const segments = holdings.map(([label, amount]) => {
    const share = total ? amount / total * 100 : 0;
    const segment = { label, amount, color: colors[label], share, offset };
    offset += share;
    return segment;
  });
  return { segments, total };
}

const overview = makeChart(portfolio.map(([label, amount]) => [label, amount]));
const savings = portfolio.find(([label]) => label === "Savings");
const accounts: Holding[] = [...(savings?.[2] ?? [])];
const remainder = (savings?.[1] ?? 0) - accounts.reduce((sum, [, amount]) => sum + amount, 0);
if (remainder > 0) accounts.push(["Unallocated", remainder]);
const breakdown = makeChart(accounts);

type Segment = (typeof overview.segments)[number];

function arcPath({ offset, share }: Segment) {
  function point(percent: number) {
    const angle = percent * Math.PI / 50;
    return [50 + 42 * Math.sin(angle), 50 - 42 * Math.cos(angle)].join(" ");
  }
  const gap = Math.min(.5, share / 4);
  return `M ${point(offset + gap / 2)} A 42 42 0 ${share - gap > 50 ? 1 : 0} 1 ${point(offset + share - gap / 2)}`;
}

type Totals = Record<"Stocks" | "Bonds" | "Gold" | "Savings" | "FD", number>;

export default function PortfolioCard({ totals }: { totals?: Totals }) {
  const details: Holding[] = totals ? [["FD", totals.FD], ["Savings AC", totals.Savings]] : [...(savings?.[2] ?? [])];
  const chart = totals ? makeChart([
    ["Stocks", totals.Stocks], ["Bonds", totals.Bonds], ["Gold", totals.Gold],
    ["Savings", totals.Savings + totals.FD],
  ]) : overview;
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <article className="dash-panel portfolio">
      <PanelHeading title="Investment Portfolio" to={totals ? undefined : "/assets"} />
      <PortfolioDonut chart={chart} accounts={details} onSavings={() => {
        setOpen(true);
        dialog.current?.showModal();
      }} />
      <dialog ref={dialog} aria-labelledby="savings-title" onClose={() => setOpen(false)}
        className="m-auto w-96 max-w-[92vw] rounded-3xl border border-white/15 bg-navbar p-6 text-sm text-white shadow-2xl backdrop:bg-black/75">
        <div className="mb-6 flex items-center justify-between">
          <h3 id="savings-title" className="text-lg font-semibold">Savings breakdown</h3>
          <button type="button" className="min-h-11 cursor-pointer rounded-full bg-field px-4 hover:bg-white/15"
            onClick={() => dialog.current?.close()}>← Back</button>
        </div>
        {open && <PortfolioDonut chart={totals ? makeChart(details) : breakdown} />}
      </dialog>
    </article>
  );
}

function PortfolioDonut({ chart, accounts, onSavings }: { chart: typeof overview; accounts?: Holding[]; onSavings?: () => void }) {
  const { segments, total } = chart;
  const progress = useContext(DashboardProgress);
  const [preview, setPreview] = useState<Segment | null>(null);
  const [selected, setSelected] = useState<Segment | null>(null);
  const active = segments.find(item => item.label === (preview ?? selected)?.label);

  function interaction(segment: Segment) {
    return {
      onMouseEnter: () => setPreview(segment),
      onMouseLeave: () => setPreview(null),
      onClick: () => {
        setPreview(null);
        if (segment.label === "Savings" && onSavings) {
          setSelected(null);
          onSavings();
          return;
        }
        setSelected(current => current?.label === segment.label ? null : segment);
      },
    };
  }

  return (
    <div className="grid gap-[2em]" onKeyDown={event => {
      if (event.key === "Escape") {
        setSelected(null);
        setPreview(null);
      }
    }}>
      <div className="relative mx-auto grid size-[13em] place-items-center">
        <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full" fill="none">
          {segments.map(segment => (
            <path key={segment.label} d={arcPath({
              ...segment,
              share: Math.min(segment.share, Math.max(0, progress * 100 - segment.offset)),
            })}
              className={`cursor-pointer motion-safe:transition-[stroke-width,opacity] motion-safe:duration-200 ${segment.color}`}
              stroke="currentColor" strokeWidth={active === segment ? 15 : 11}
              opacity={active && active !== segment ? .38 : 1}
              {...interaction(segment)}
            />
          ))}
        </svg>
        <p className="pointer-events-none text-center tabular-nums">
          <span className={`block font-medium ${active?.color ?? "text-muted"}`}>{active?.label ?? "Total LKR"}</span>
          <strong className="block text-[1.5em]"><CountUp value={(active?.amount ?? total)} /></strong>
          {active && <span className="block text-muted">LKR · {active.share.toFixed(1)}%</span>}
        </p>
      </div>
      <ul className="mx-auto grid w-full max-w-72 gap-1">
        {segments.map(segment => {
          const { label, amount, color, share } = segment;
          const details = label === "Savings" ? accounts : undefined;
          return (
          <li key={label} className="text-[1.1em]">
            <button type="button" aria-pressed={details ? undefined : selected?.label === label}
              aria-haspopup={details ? "dialog" : undefined}
              className={`flex min-h-8 w-full cursor-pointer items-center justify-between gap-1 rounded-lg px-1 focus-visible:underline motion-safe:transition-colors ${active === segment ? "bg-white/10" : ""}`}
              {...interaction(segment)}
              onFocus={() => setPreview(segment)}
              onBlur={() => setPreview(null)}>
              <span className="flex items-center gap-1.5 font-semibold">
                <span className={`size-2 rounded-full bg-current ${color}`} />
                {label}
                <span className="text-[.85em] font-normal text-muted">{share.toFixed(1)}%</span>
              </span>
              <span><CountUp value={amount} /> <small className="text-[.58rem]">LKR</small></span>
            </button>
            {details && (
              <div className="mt-2 ml-1 border-l border-emerald-400/40 pl-4 text-[.9em] text-muted">
                <dl className="grid gap-2">
                  {details.map(([name, value]) => (
                    <div key={name} className="flex justify-between">
                      <dt>{name}</dt>
                      <dd><CountUp value={value} /> <small>LKR</small></dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </li>
          );
        })}
      </ul>
    </div>
  );
}
