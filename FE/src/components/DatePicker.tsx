import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

type Props = {
  label: string;
  name: string;
  defaultValue: string;
  min: string;
  max: string;
};

const iso = (date: Date) => date.toISOString().slice(0, 10);
const dateLabel = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone: "UTC" });
const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export default function DatePicker({ label, name, defaultValue, min, max }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const calendar = useRef<HTMLDivElement>(null);
  const dayButton = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState(defaultValue);
  const [cursor, setCursor] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const date = new Date(cursor);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const start = new Date(Date.UTC(year, month, 1));
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const [yyyy, mm, dd] = value.split("-");

  useLayoutEffect(() => {
    const panel = calendar.current;
    const button = trigger.current;
    if (!open || !panel || !button) return;
    const drawer = button.closest("dialog");
    function position() {
      if (!panel || !button) return;
      const rect = button.getBoundingClientRect();
      const top = drawer?.querySelector(".drawer-header")?.getBoundingClientRect().bottom
        ?? drawer?.getBoundingClientRect().top ?? 0;
      const bottom = drawer?.getBoundingClientRect().bottom ?? window.innerHeight;
      const above = rect.top - top - 16;
      const below = bottom - rect.bottom - 16;
      const flip = below < panel.scrollHeight + 2 && above > below;
      panel.style.top = flip ? "auto" : "calc(100% + 8px)";
      panel.style.bottom = flip ? "calc(100% + 8px)" : "auto";
      panel.style.maxHeight = Math.max(0, flip ? above : below) + "px";
    }
    position();
    const day = dayButton.current;
    if (day) {
      day.focus({ preventScroll: true });
      const offset = day.getBoundingClientRect().top - panel.getBoundingClientRect().top;
      if (offset < 0 || offset + day.offsetHeight > panel.clientHeight) {
        panel.scrollTop += offset - panel.clientHeight / 2 + day.offsetHeight / 2;
      }
    }
    window.addEventListener("resize", position);
    drawer?.addEventListener("scroll", position);
    return () => {
      window.removeEventListener("resize", position);
      drawer?.removeEventListener("scroll", position);
    };
  }, [open, cursor]);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function move(next: string) {
    setCursor(next < min ? min : next > max ? max : next);
  }

  function changeMonth(delta: number) {
    const last = new Date(Date.UTC(year, month + delta + 1, 0)).getUTCDate();
    move(iso(new Date(Date.UTC(year, month + delta, Math.min(last, date.getUTCDate())))));
  }

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <div ref={root} className="relative min-w-0"
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}>
      <input type="hidden" name={name} value={value} />
      <button ref={trigger} type="button" aria-expanded={open} aria-controls={id}
        className="flex h-13 w-full cursor-pointer items-center justify-between gap-2 tabular-nums"
        onClick={() => { setCursor(value); setOpen(!open); }}>
        <span className="sr-only">{label}</span>
        {[dd, mm, yyyy].map((part, i) => (
          <span key={["DD", "MM", "YYYY"][i]} className="flex-1 border-b border-muted py-2">
            {part} <small className="text-[.6rem] text-muted">{["DD", "MM", "YYYY"][i]}</small>
          </span>
        ))}
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M7 2v6m10-6v6M3 10h18M7 15h2m2 0h2m2 0h2" />
        </svg>
      </button>
      {open && (
        <div ref={calendar} id={id} role="group" aria-label={label}
          className="date-calendar absolute right-0 z-20 w-full overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-field p-3 shadow-2xl sm:w-80">
          {min.slice(0, 4) !== max.slice(0, 4) && (
            <div className="mb-2 flex items-center justify-between text-xs">
              <button type="button" className="min-h-9 cursor-pointer px-2 disabled:opacity-40"
                disabled={year <= Number(min.slice(0, 4))} onClick={() => changeMonth(-12)}>− Year</button>
              <button type="button" className="min-h-9 cursor-pointer px-2"
                onClick={() => changeMonth(-120)}>− 10 years</button>
              <button type="button" className="min-h-9 cursor-pointer px-2 disabled:opacity-40"
                disabled={year >= Number(max.slice(0, 4))} onClick={() => changeMonth(12)}>+ Year</button>
            </div>
          )}
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Previous month" className="dash-arrow disabled:opacity-30"
              disabled={cursor.slice(0, 7) === min.slice(0, 7)} onClick={() => changeMonth(-1)}>‹</button>
            <strong aria-live="polite">{monthLabel.format(start)}</strong>
            <button type="button" aria-label="Next month" className="dash-arrow disabled:opacity-30"
              disabled={cursor.slice(0, 7) === max.slice(0, 7)} onClick={() => changeMonth(1)}>›</button>
          </div>
          <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(day => (
              <span className="py-2 text-muted" key={day}>{day}</span>
            ))}
            {Array.from({ length }, (_, i) => {
              const day = new Date(Date.UTC(year, month, i + 1));
              const key = iso(day);
              return (
                <button key={key} type="button" ref={key === cursor ? dayButton : undefined}
                  className="h-10 cursor-pointer rounded-full hover:bg-white/10 focus-visible:underline aria-pressed:bg-white aria-pressed:text-black disabled:opacity-30"
                  aria-label={dateLabel.format(day)} aria-pressed={key === value}
                  tabIndex={key === cursor ? 0 : -1} disabled={key < min || key > max}
                  style={{ gridColumnStart: i === 0 ? (start.getUTCDay() + 6) % 7 + 1 : undefined }}
                  onClick={() => { setValue(key); close(); }}
                  onKeyDown={event => {
                    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
                    if (Object.hasOwn(steps, event.key)) {
                      event.preventDefault();
                      move(iso(new Date(Date.UTC(year, month, i + 1 + steps[event.key]))));
                    }
                  }}>
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
