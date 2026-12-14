import { useId, useLayoutEffect, useRef } from "react";
import { Link } from "react-router";
import { useToast } from "../context/useToast";
import NavIcon from "./NavIcon";
import avatar from "../assets/profile-placeholder.svg";

export default function ProfileMenu() {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const toast = useToast();

  useLayoutEffect(() => {
    const button = trigger.current;
    const panel = menu.current;
    if (!button || !panel) return;

    const position = () => {
      const { bottom, right } = button.getBoundingClientRect();
      const top = bottom + 8;
      panel.style.top = top + "px";
      panel.style.right = Math.max(0, document.documentElement.clientWidth - right) + "px";
      panel.style.maxHeight = "calc(100dvh - " + top + "px - 1rem)";
    };
    const update = () => {
      if (!panel.matches(":popover-open")) return;
      if (button.getBoundingClientRect().bottom <= 0) panel.hidePopover();
      else position();
    };
    panel.addEventListener("beforetoggle", position);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update);
    return () => {
      panel.removeEventListener("beforetoggle", position);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, []);

  function unavailable(section: string) {
    menu.current?.hidePopover();
    toast("error", section + " is unavailable until an account service is connected.");
  }

  return (
    <>
      <button ref={trigger} type="button" aria-label="Profile menu" popoverTarget={id}
        className="size-12 cursor-pointer overflow-hidden rounded-full border border-white hover:brightness-110 focus-visible:brightness-125">
        <img src={avatar} alt="" className="size-full object-cover" />
      </button>
      <div ref={menu} id={id} popover="auto" aria-label="Account"
        className="fixed inset-auto m-0 w-56 max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-2xl border border-white/15 bg-linear-to-br from-field to-navbar p-3 text-sm text-white shadow-2xl"
        onBlur={event => {
          if (event.relatedTarget instanceof HTMLButtonElement && event.relatedTarget.popoverTargetElement === event.currentTarget) return;
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
            event.currentTarget.hidePopover();
          }
        }}>
        {(["Profile", "Settings"] as const).map(label => (
          <button key={label} type="button" onClick={() => unavailable(label)}
            className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-full pl-6 hover:bg-white/10 focus-visible:bg-white/10 [&>svg]:fill-current [&>svg]:[fill-rule:evenodd]">
            <NavIcon name={label === "Profile" ? "borrowers" : "settings"} />
            {label}
          </button>
        ))}
        <Link to="/login" replace
          className="mt-5 flex min-h-11 items-center justify-center gap-3 rounded-full border border-red-500 hover:bg-red-500/15 focus-visible:bg-red-500/15 [&>svg]:text-red-500">
          Sign out <NavIcon name="logout" />
        </Link>
      </div>
    </>
  );
}
