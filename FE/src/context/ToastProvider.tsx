import { useEffect, useState, type ReactNode } from "react";
import { ToastContext, type ToastKind } from "./useToast";

type Toast = { kind: ToastKind; message: string };

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!toast || hovered || focused) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast, hovered, focused]);

  function dismiss() {
    setToast(null);
    setHovered(false);
    setFocused(false);
  }

  const success = toast?.kind === "success";

  return (
    <ToastContext.Provider value={(kind, message) => setToast({ kind, message })}>
      {children}
      <div className="fixed inset-x-4 top-4 z-50 sm:left-auto sm:w-88">
        {toast && (
          <div
            className={`flex items-center gap-3 rounded-control border py-3 pr-2 pl-4 text-sm text-white shadow-xl ${
              success ? "border-emerald-300/50 bg-emerald-950" : "border-red-300/50 bg-red-950"
            }`}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          >
            <div role={success ? "status" : "alert"} className="min-w-0 flex-1 wrap-anywhere">
              <strong className={success ? "text-emerald-300" : "text-red-300"}>
                {success ? "Success" : "Error"}
              </strong>
              <p className="mt-1">{toast.message}</p>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              className="size-11 cursor-pointer rounded-lg text-xl text-muted hover:bg-white/10 hover:text-white"
              onClick={dismiss}
            >
              ×
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
