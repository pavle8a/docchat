/**
 * A labeled text input from the design system (see CLAUDE.md "Inputs").
 * Pass `hint` for help text below the input.
 */
type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  hint?: string;
  invalid?: boolean;
};

export function Field({ label, name, hint, invalid, ...inputProps }: FieldProps) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={invalid || undefined}
        aria-describedby={hintId}
        className={`mt-2 block h-9 w-full rounded-md border bg-white px-3 text-sm placeholder:text-ink-3 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent/30 ${
          invalid ? "border-danger" : "border-line-strong"
        }`}
        {...inputProps}
      />
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-ink-3">
          {hint}
        </p>
      )}
    </div>
  );
}
