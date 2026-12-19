// A question with a few answers, where people choose exactly one.
// "options" is a list of { value, label, hint? }. Real radio buttons, so the
// arrow keys and screen readers work without extra code.
export default function ChoiceGroup({ name, label, options, defaultValue, error, renderLabel, className = "" }) {
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className={className}>
        {options.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-start gap-3 rounded-control py-1.5">
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={option.value === defaultValue}
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            <span className="min-w-0">
              {renderLabel ? renderLabel(option) : <span className="font-semibold">{option.label}</span>}
              {option.hint && <span className="block text-sm text-muted">{option.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
