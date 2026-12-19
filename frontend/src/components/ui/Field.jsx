import { useId } from "react";

// Label, hint and error message for an input. "children" gets the input attributes.
export default function Field({ label, hint, error, action, className = "", children }) {
  const id = useId();
  const message = error || hint;

  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between gap-4">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {action}
      </div>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": message ? `${id}-message` : undefined,
        className: `min-h-11 w-full rounded-control border bg-surface px-3 placeholder:text-muted ${error ? "border-danger" : "border-line-strong"}`,
      })}
      {message && (
        <p id={`${id}-message`} className={`mt-1.5 text-sm ${error ? "text-danger" : "text-muted"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
