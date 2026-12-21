import type { validatePassword } from "../lib/validation";

export default function PasswordRequirements({ validation }: { validation: ReturnType<typeof validatePassword> }) {
  return (
    <>
      <ul id="requirements" aria-label="Password requirements" className="mt-3 space-y-1 text-xs leading-5">
        {validation.requirements.map(({ label, met }) => (
          <li key={label} className="flex items-start gap-2">
            <span aria-hidden="true" className="grid h-5 w-4 shrink-0 place-items-center">
              {met ? (
                <svg className="size-4 text-emerald-400" viewBox="0 0 16 16" fill="none">
                  <path d="m3 8 3.25 3.25L13 4.5" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : <span className="size-2 rounded-full border border-current" />}
            </span>
            <span><span className="sr-only">{met ? "Met. " : "Required. "}</span>{label}</span>
          </li>
        ))}
      </ul>
      {validation.tooLong && <p role="alert" className="mt-2 text-red-300">Your password is too long. Please shorten it.</p>}
      <span className="sr-only" role="status">
        {validation.requirements.filter(rule => rule.met).length} of {validation.requirements.length} password requirements met.
      </span>
    </>
  );
}
