import { useId, useLayoutEffect, useRef } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import NavIcon from "./NavIcon";

const menuItem = "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-full pl-6 hover:bg-white/10 focus-visible:bg-white/10 [&>svg]:fill-current [&>svg]:[fill-rule:evenodd]";

export default function ProfileMenu() {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const { state, logout } = useAuth();
  const name = state.status === "authenticated" ? state.profile.fullName.trim() : "";
  const initials = name.split(/\s+/).slice(0, 3).map(word => Array.from(word)[0]).join("").toUpperCase();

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
      <button ref={trigger} type="button" aria-label="Profile menu" title={name} popoverTarget={id}
        className="grid size-12 cursor-pointer place-items-center overflow-hidden rounded-full border border-white bg-nav-item font-semibold hover:brightness-110 focus-visible:brightness-125">
        <span aria-hidden="true" className={initials.length > 2 ? "text-xs" : "text-base"}>{initials}</span>
      </button>
      <div ref={menu} id={id} popover="auto" aria-label="Account"
        className="fixed inset-auto m-0 w-56 max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-2xl border border-white/15 bg-linear-to-br from-field to-navbar p-3 text-sm text-white shadow-2xl"
        onBlur={event => {
          if (event.relatedTarget instanceof HTMLButtonElement && event.relatedTarget.popoverTargetElement === event.currentTarget) return;
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
            event.currentTarget.hidePopover();
          }
        }}>
        <Link to="/profile" className={menuItem} onClick={() => menu.current?.hidePopover()}>
          <NavIcon name="borrowers" />
          Profile
        </Link>
        <button type="button" onClick={() => unavailable("Settings")} className={menuItem}>
          <NavIcon name="settings" />
          Settings
        </button>
        <button type="button" onClick={logout}
          className="mt-5 flex min-h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-red-500 hover:bg-red-500/15 focus-visible:bg-red-500/15 [&>svg]:text-red-500">
          Sign out <NavIcon name="logout" />
        </button>
      </div>
    </>
  );
}
