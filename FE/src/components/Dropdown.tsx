import { useId, useRef } from "react";

type DropdownProps<T extends string> = {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
};

export default function Dropdown<T extends string>({
  label, value, options, onChange,
}: DropdownProps<T>) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const selected = options.findIndex(item => item.value === value);

  function focusOption(index: number) {
    const items = popup.current?.querySelectorAll("button");
    if (items?.length) items[(index + items.length) % items.length].focus({ preventScroll: true });
  }

  function positionMenu() {
    const menu = popup.current;
    const anchor = trigger.current;
    if (!menu || !anchor || !menu.matches(":popover-open")) return;
    const rect = anchor.getBoundingClientRect();
    const above = rect.top - 14;
    const below = window.innerHeight - rect.bottom - 14;
    const flip = below < menu.scrollHeight + 2 && above > below;
    menu.style.width = `max(9rem, ${rect.width}px)`;
    menu.style.maxHeight = Math.max(0, flip ? above : below) + "px";
    menu.style.left = Math.max(8, Math.min(rect.right - menu.offsetWidth, document.documentElement.clientWidth - menu.offsetWidth - 8)) + "px";
    menu.style.top = (flip ? rect.top - menu.offsetHeight - 6 : rect.bottom + 6) + "px";
  }

  return (
    <div className="dropdown-root relative inline-flex">
      <button
        ref={trigger}
        type="button"
        className="dropdown"
        data-empty={value === ""}
        popoverTarget={id}
        aria-haspopup="menu"
        disabled={!options.length}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            popup.current?.showPopover();
          }
        }}
      >
        <span className="sr-only">{label} </span>
        {options[selected]?.label}
        <svg aria-hidden="true" viewBox="0 0 10 6" className="absolute top-1/2 right-4 h-1.5 w-2.5 -translate-y-1/2 fill-current motion-safe:transition-transform">
          <path d="M.5 1h9L5 5.5Z" />
        </svg>
      </button>
      <div
        ref={node => {
          popup.current = node;
          if (!node) return;
          function dismiss(event: Event) {
            if (event.target !== node && node?.matches(":popover-open")) node.hidePopover();
          }
          window.addEventListener("scroll", dismiss, true);
          window.addEventListener("resize", dismiss);
          return () => {
            window.removeEventListener("scroll", dismiss, true);
            window.removeEventListener("resize", dismiss);
            popup.current = null;
          };
        }}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        className="dropdown-menu"
        onToggle={event => {
          if (event.currentTarget.matches(":popover-open")) {
            positionMenu();
            focusOption(Math.max(0, selected));
          }
        }}
        onKeyDown={event => {
          if (event.key === "Tab") {
            popup.current?.hidePopover();
            trigger.current?.focus({ preventScroll: true });
          }
          if (event.key === "Escape") {
            event.preventDefault();
            popup.current?.hidePopover();
            trigger.current?.focus();
          }
        }}
      >
        {options.map((item, index) => (
          <button
            type="button"
            key={item.value}
            role="menuitemradio"
            aria-checked={index === selected}
            tabIndex={-1}
            onKeyDown={event => {
              const keys: Record<string, number> = {
                ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: options.length - 1,
              };
              if (Object.hasOwn(keys, event.key)) {
                event.preventDefault();
                focusOption(keys[event.key]);
              }
            }}
            onClick={() => {
              popup.current?.hidePopover();
              trigger.current?.focus({ preventScroll: true });
              onChange(item.value);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
