import { useId, useState, type ComponentProps } from "react";

type InputFieldProps = Omit<ComponentProps<"input">, "type"> & {
  label: string;
  hideLabel?: boolean;
  error?: string;
  type?: "text" | "email" | "password" | "tel" | "url" | "search" | "number" | "date";
};

export default function InputField({
  label,
  hideLabel = false,
  error,
  id,
  type = "text",
  className = "",
  ...props
}: InputFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label htmlFor={inputId} className={hideLabel ? "sr-only" : undefined}>{label}</label>
      <div className={hideLabel ? "relative" : "relative mt-2"}>
        <input
          {...props}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={error ? inputId + "-error" : props["aria-describedby"]}
          id={inputId}
          type={isPassword && visible ? "text" : type}
          className={`input-field ${isPassword ? "pr-12" : ""} ${className}`}
        />
        {isPassword && (
          <button
            type="button"
            disabled={props.disabled}
            className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center rounded-control hover:text-white"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <path d="M2 12Q12 -4 22 12Q12 28 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {visible && <path d="M3 3L21 21" />}
            </svg>
          </button>
        )}
      </div>
      {error && (
        <p id={inputId + "-error"} role="alert" className="mt-1 text-red-300">{error}</p>
      )}
    </div>
  );
}
