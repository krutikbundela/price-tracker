import type { ReactNode, Ref } from 'react';

export function IconButton({
  label,
  icon,
  disabled = false,
  busy = false,
  onActivate,
  ref,
}: {
  label: string;
  icon: ReactNode;
  disabled?: boolean;
  busy?: boolean;
  onActivate: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  if (!label.trim()) throw Error('Icon action label required');
  return (
    <button
      ref={ref}
      type="button"
      className="pt-action pt-icon-action"
      data-variant="secondary"
      aria-label={label}
      disabled={disabled}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      onClick={(event) => {
        if (disabled || busy) event.preventDefault();
        else onActivate();
      }}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
