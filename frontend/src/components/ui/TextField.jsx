import Field from "./Field";

// "isMultiline" is for longer texts. Everything else is explained in Field.jsx.
export default function TextField({ label, hint, error, action, className, isMultiline = false, ...inputProps }) {
  return (
    <Field label={label} hint={hint} error={error} action={action} className={className}>
      {({ className: style, ...attributes }) =>
        isMultiline ? (
          <textarea className={`py-2 ${style}`} {...attributes} {...inputProps} />
        ) : (
          <input className={style} {...attributes} {...inputProps} />
        )
      }
    </Field>
  );
}
