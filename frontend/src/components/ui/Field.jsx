import { useId } from "react";

// The frame around one input: label above, hint or error below. Screen readers
// read that message together with the input, because its id is in
// aria-describedby. An error replaces the hint, so people read only what they
// have to change. "children" is a function that gets the attributes for the input.
// "action" is an optional button next to the label.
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
