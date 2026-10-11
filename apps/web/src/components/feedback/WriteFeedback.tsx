import { Revision } from '@price-tracker/contracts';
import { Notice } from './Feedback.js';
import { ActionButton } from '../ui/ActionButton.js';

const safeCopy = {
  unavailable: 'This service is unavailable. Your safe draft remains here.',
  network: 'The read could not complete. Check your connection before trying again.',
  protocol: 'The response could not be verified. No unverified information was applied.',
  forbidden: 'This resource is unavailable to the current account.',
  rateLimited: 'Too many requests. Wait for the permitted retry time.',
} as const;
export function SafeFailurePanel({ kind }: { kind: keyof typeof safeCopy }) {
  return (
    <Notice
      title="Unable to complete"
      detail={Object.hasOwn(safeCopy, kind) ? safeCopy[kind] : safeCopy.protocol}
      tone="error"
      announcement="polite"
    />
  );
}
export function RevisionConflictPanel(props: {
  draftSummary: string;
  savedSummary: string;
  savedRevision: string;
  differences: readonly string[];
  onReview: () => void;
  onDiscard: () => void;
}) {
  const revision = Revision.parse(props.savedRevision);
  if (props.differences.length > 16) throw Error('Conflict differences must be bounded');
  return (
    <Notice
      title="Saved version changed"
      detail="Your draft is preserved. Review the latest saved version before a deliberate new submission."
      tone="warning"
      action={
        <div className="pt-stack">
          <p>Draft: {props.draftSummary}</p>
          <p>
            Saved revision {revision}: {props.savedSummary}
          </p>
          <ul>
            {props.differences.map((difference, index) => (
              <li key={index}>{difference}</li>
            ))}
          </ul>
          <div className="pt-inline">
            <ActionButton label="Review changes" onActivate={props.onReview} variant="secondary" />
            <ActionButton label="Discard draft" onActivate={props.onDiscard} variant="subtle" />
          </div>
        </div>
      }
    />
  );
}
export function UncertainWritePanel({
  onReconcile,
  pending = false,
}: {
  onReconcile: () => void;
  pending?: boolean;
}) {
  return (
    <Notice
      title="Submission outcome unknown"
      detail="The operation may have committed. Check its outcome before any new submission. Closing this message does not cancel submitted work."
      tone="warning"
      action={
        <ActionButton
          label="Check outcome"
          busy={pending}
          onActivate={onReconcile}
          variant="secondary"
        />
      }
    />
  );
}
