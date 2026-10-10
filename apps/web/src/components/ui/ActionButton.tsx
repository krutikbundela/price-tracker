import type { Ref } from 'react';

export type ActionVariant = 'primary' | 'secondary' | 'subtle' | 'destructive';
type Common = {
  label: string;
  variant?: ActionVariant;
  size?: 'default' | 'compact';
  disabled?: boolean;
  busy?: boolean;
  busyLabel?: string;
  describedBy?: string;
  ref?: Ref<HTMLButtonElement>;
};
export type ActionButtonProps = Common &
  ({ type?: 'button'; onActivate: () => void } | { type: 'submit'; onActivate?: never });

export function ActionButton({
  label,
  variant = 'primary',
  size = 'default',
  disabled = false,
  busy = false,
  busyLabel = 'Working…',
  describedBy,
  ref,
  ...action
}: ActionButtonProps) {
  if (!label.trim()) throw Error('Action label required');
  return (
    <button
      ref={ref}
      type={action.type ?? 'button'}
      className="pt-action"
      data-variant={variant}
      data-size={size}
      disabled={disabled}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      aria-describedby={describedBy}
      onClick={(event) => {
        if (disabled || busy) {
          event.preventDefault();
          return;
        }
        // Submit is owned exclusively by the form's guarded onSubmit controller.
        if (action.type !== 'submit') action.onActivate();
      }}
    >
      <span>{label}</span>
      {busy && <span className="pt-action-progress">{busyLabel}</span>}
    </button>
  );
}
