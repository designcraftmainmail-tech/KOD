import { createPortal } from "react-dom";

export default function AuthLoader({ label }: { label: string }) {
  return createPortal(
    <div
      role="status"
      className="fixed inset-0 z-50 grid cursor-wait place-content-center justify-items-center gap-4 bg-black/85 text-sm font-medium text-white backdrop-blur-sm"
    >
      <span aria-hidden="true" className="size-10 rounded-full border-[3px] border-white/20 border-t-white motion-safe:animate-spin" />
      {label}
    </div>,
    document.body,
  );
}
