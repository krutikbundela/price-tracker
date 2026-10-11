import {
  useId,
  type ReactNode,
  type Ref,
  type HTMLInputAutoCompleteAttribute,
  type HTMLAttributes,
  type CompositionEventHandler,
} from 'react';

export type FieldCopy = { label: string; description?: string; error?: string; required?: boolean };
type Control = FieldCopy & { id?: string; name?: string; disabled?: boolean; onBlur?: () => void };
function descriptions(id: string, copy: FieldCopy) {
  return (
    [copy.description && id + '-help', copy.error && id + '-error'].filter(Boolean).join(' ') ||
    undefined
  );
}
export function Field({
  id,
  label,
  description,
  error,
  required = false,
  children,
}: FieldCopy & { id: string; children: ReactNode }) {
  return (
    <div className="pt-field">
      <label htmlFor={id}>
        {label} <span>({required ? 'required' : 'optional'})</span>
      </label>
      {children}
      {description && (
        <p id={id + '-help'} className="pt-field-help">
          {description}
        </p>
      )}
      {error && (
        <p id={id + '-error'} className="pt-field-error">
          {error}
        </p>
      )}
    </div>
  );
}
export type TextInputProps = Control & {
  value: string;
  onValueChange: (value: string) => void;
  ref?: Ref<HTMLInputElement>;
  readOnly?: boolean;
  type?: 'text' | 'email' | 'search' | 'tel' | 'url';
  autoComplete?: HTMLInputAutoCompleteAttribute;
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  onCompositionStart?: CompositionEventHandler<HTMLInputElement>;
  onCompositionEnd?: CompositionEventHandler<HTMLInputElement>;
};
export function TextInput({
  id: suppliedId,
  value,
  onValueChange,
  ref,
  type = 'text',
  ...props
}: TextInputProps) {
  const generated = useId(),
    id = suppliedId ?? generated;
  return (
    <Field {...props} id={id}>
      <input
        id={id}
        name={props.name}
        ref={ref}
        className="pt-input"
        type={type}
        value={value}
        disabled={props.disabled}
        readOnly={props.readOnly}
        required={props.required}
        autoComplete={props.autoComplete}
        inputMode={props.inputMode}
        aria-invalid={!!props.error || undefined}
        aria-describedby={descriptions(id, props)}
        onChange={(event) => onValueChange(event.target.value)}
        onBlur={props.onBlur}
        onCompositionStart={props.onCompositionStart}
        onCompositionEnd={props.onCompositionEnd}
      />
    </Field>
  );
}
export type SelectFieldProps = Control & {
  value: string;
  onValueChange: (value: string) => void;
  ref?: Ref<HTMLSelectElement>;
  options: readonly { id: string; label: string; disabled?: boolean }[];
  emptyLabel?: string;
};
export function SelectField({
  id: suppliedId,
  value,
  options,
  onValueChange,
  emptyLabel = 'Choose an option',
  ref,
  ...props
}: SelectFieldProps) {
  const generated = useId(),
    id = suppliedId ?? generated;
  const ids = options.map((option) => option.id);
  if (ids.some((id) => !id) || new Set(ids).size !== ids.length)
    throw Error('Select option IDs must be nonempty and unique');
  return (
    <Field {...props} id={id}>
      <select
        id={id}
        name={props.name}
        value={value}
        ref={ref}
        disabled={props.disabled}
        required={props.required}
        aria-invalid={!!props.error || undefined}
        aria-describedby={descriptions(id, props)}
        onBlur={props.onBlur}
        onChange={(event) => {
          const next = event.target.value;
          if (next === '' || options.some((option) => option.id === next && !option.disabled))
            onValueChange(next);
        }}
      >
        <option value="">{emptyLabel}</option>
        {value && !ids.includes(value) && (
          <option value={value} disabled>
            Selection unavailable — choose again
          </option>
        )}
        {options.map((option) => (
          <option key={option.id} value={option.id} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
export type BooleanFieldProps = Control & {
  checked: boolean;
  onValueChange: (value: boolean) => void;
  ref?: Ref<HTMLInputElement>;
  busy?: boolean;
};
function BooleanField({
  id: suppliedId,
  checked,
  onValueChange,
  ref,
  busy = false,
  kind,
  ...props
}: BooleanFieldProps & { kind: 'checkbox' | 'switch' }) {
  const generated = useId(),
    id = suppliedId ?? generated;
  return (
    <div className="pt-field">
      <label htmlFor={id} className="pt-check-target">
        <input
          id={id}
          ref={ref}
          type="checkbox"
          role={kind === 'switch' ? 'switch' : undefined}
          name={props.name}
          checked={checked}
          disabled={props.disabled}
          required={props.required}
          aria-disabled={busy || undefined}
          aria-busy={busy || undefined}
          aria-invalid={!!props.error || undefined}
          aria-describedby={descriptions(id, props)}
          onBlur={props.onBlur}
          onClick={(event) => {
            if (busy) event.preventDefault();
          }}
          onChange={(event) => {
            if (!busy && !props.disabled) onValueChange(event.target.checked);
          }}
        />
        <span>
          {props.label} ({props.required ? 'required' : 'optional'})
        </span>
        {kind === 'switch' && <span aria-hidden="true">{checked ? 'On' : 'Off'}</span>}
      </label>
      {props.description && (
        <p id={id + '-help'} className="pt-field-help">
          {props.description}
        </p>
      )}
      {props.error && (
        <p id={id + '-error'} className="pt-field-error">
          {props.error}
        </p>
      )}
      {busy && <p>Updating…</p>}
    </div>
  );
}
export function CheckboxField(props: BooleanFieldProps) {
  return <BooleanField {...props} kind="checkbox" />;
}
export function SwitchField(props: BooleanFieldProps) {
  return <BooleanField {...props} kind="switch" />;
}

export function ErrorSummary({
  errors,
  ref,
}: {
  errors: readonly { id: string; label: string; message: string }[];
  ref?: Ref<HTMLDivElement>;
}) {
  const heading = useId();
  if (!errors.length) return null;
  return (
    <div
      className="pt-notice pt-stack"
      data-tone="error"
      ref={ref}
      tabIndex={-1}
      role="region"
      aria-labelledby={heading}
    >
      <h3 id={heading}>Review these fields</h3>
      <ul>
        {errors.map((error) => (
          <li key={error.id}>
            <a
              href={'#' + error.id}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(error.id)?.focus();
              }}
            >
              {error.label}: {error.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
