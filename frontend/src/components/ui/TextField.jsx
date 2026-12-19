import { useId } from "react";

// A text input with its label. Screen readers read the message below together
// with the input, because its id is in aria-describedby. An error replaces the
// hint, so people read only what they have to change.
// "action" is an optional button next to the label. "isMultiline" is for longer texts.
export default function TextField({ label, hint, error, action, isMultiline = false, className = "", ...inputProps }) {
  const id = useId();
  const message = error || hint;
  const Input = isMultiline ? "textarea" : "input";

  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between gap-4">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {action}
      </div>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? `${id}-message` : undefined}
        className={`min-h-11 w-full rounded-control border bg-surface px-3 ${isMultiline ? "py-2" : ""} placeholder:text-muted ${error ? "border-danger" : "border-line-strong"}`}
        {...inputProps}
      />
      {message && (
        <p id={`${id}-message`} className={`mt-1.5 text-sm ${error ? "text-danger" : "text-muted"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
