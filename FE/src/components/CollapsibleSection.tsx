import { useId, useState, type ReactNode } from "react";

type Props = { title: string; children: ReactNode; className?: string };

export default function CollapsibleSection({ title, children, className }: Props) {
  const [expanded, setExpanded] = useState(true);
  const panelId = useId();

  return (
    <section className={className}>
      <h2>
        <button
          type="button"
          className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl bg-white px-5 py-3 text-left text-sm font-bold text-black hover:bg-neutral-100"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded(open => !open)}
        >
          {title}
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20"
            className={expanded ? "rotate-180 motion-safe:transition-transform" : "motion-safe:transition-transform"}>
            <path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </h2>
      <div id={panelId} hidden={!expanded}>{children}</div>
    </section>
  );
}
