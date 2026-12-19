import Field from "./Field";

// "options" is an object: { value: "Text that people see" }.
// "placeholder" is an empty first choice.
export default function SelectField({ label, hint, error, className, options, placeholder, ...selectProps }) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(attributes) => (
        <select {...attributes} {...selectProps}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {Object.entries(options).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
