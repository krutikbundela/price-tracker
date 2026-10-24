import { useId, type ReactNode } from 'react';
import { ActionButton } from '../ui/ActionButton.js';

export type NoticeTone = 'info' | 'success' | 'warning' | 'error' | 'neutral';
export function Notice({
  title,
  detail,
  tone = 'info',
  announcement = 'off',
  action,
}: {
  title: string;
  detail: string;
  tone?: NoticeTone;
  announcement?: 'off' | 'polite' | 'assertive';
  action?: ReactNode;
}) {
  const heading = useId();
  if (announcement === 'assertive' && tone !== 'error')
    throw Error('Assertive notice requires an immediate error');
  return (
    <div
      className="pt-notice pt-stack"
      data-tone={tone}
      role={
        announcement === 'assertive'
          ? 'alert'
          : announcement === 'polite'
            ? 'status'
            : 'complementary'
      }
      aria-labelledby={heading}
      aria-live={announcement === 'off' ? undefined : announcement}
      aria-atomic="true"
    >
      <h3 id={heading}>{title}</h3>
      <p>{detail}</p>
      {action}
    </div>
  );
}
export function EmptyState({
  title,
  explanation,
  action,
}: {
  title: string;
  explanation: string;
  action?: ReactNode;
}) {
  return (
    <div className="pt-stack">
      <h3>{title}</h3>
      <p>{explanation}</p>
      {action}
    </div>
  );
}
// Callers supply reviewed user-facing copy, never Error/provider objects.
export function ErrorPanel({
  explanation,
  onRetry,
  busy = false,
}: {
  explanation: string;
  onRetry?: () => void;
  busy?: boolean;
}) {
  return (
    <Notice
      tone="error"
      title="Unable to load"
      detail={explanation}
      announcement="polite"
      action={
        onRetry && (
          <ActionButton label="Retry" variant="secondary" busy={busy} onActivate={onRetry} />
        )
      }
    />
  );
}
export function BusyIndicator({ label }: { label: string }) {
  return (
    <p role="status" aria-live="polite" aria-atomic="true">
      {label}
    </p>
  );
}
export function Skeleton({
  label,
  count = 3,
  shape = 'line',
}: {
  label: string;
  count?: number;
  shape?: 'line' | 'card';
}) {
  if (!Number.isInteger(count) || count < 1 || count > 6) throw Error('Skeleton count must be 1–6');
  return (
    <div className="pt-stack" role="status" aria-live="polite" aria-label={label}>
      <span>{label}</span>
      <div className="pt-stack" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="pt-skeleton" data-shape={shape} />
        ))}
      </div>
    </div>
  );
}
export function Toast({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  return (
    <div className="pt-notice pt-inline" data-tone="info">
      <p role="status" aria-live="polite">
        {text}
      </p>
      <ActionButton label="Dismiss notice" variant="subtle" onActivate={onDismiss} />
    </div>
  );
}
