import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { createGenerationController } from '../scope/generation.js';
import { OwnerGenerationBoundary, useOwnerGeneration } from '../scope/OwnerGenerationBoundary.js';
import { Surface } from '../components/layout/Surface.js';
import { ActionButton } from '../components/ui/ActionButton.js';
import { Dialog } from '../components/ui/Dialog.js';
import { HookFormText } from '../components/ui/HookFormFields.js';
import { Toast } from '../components/feedback/Feedback.js';
import {
  SafeFailurePanel,
  RevisionConflictPanel,
  UncertainWritePanel,
} from '../components/feedback/WriteFeedback.js';

function PrivateExample({ queue }: { queue: (callback: () => boolean) => void }) {
  const lease = useOwnerGeneration();
  const { control, getValues, reset } = useForm({ defaultValues: { draft: '' } });
  const [open, setOpen] = useState(false),
    [notice, setNotice] = useState(''),
    [result, setResult] = useState('');
  const [failure, setFailure] = useState(false),
    [conflict, setConflict] = useState(false),
    [uncertain, setUncertain] = useState(false);
  const [selection, setSelection] = useState('none');
  const trigger = useRef<HTMLButtonElement>(null),
    fallback = useRef<HTMLHeadingElement>(null);
  return (
    <div className="pt-stack" aria-label="Synthetic private scope">
      <h3 ref={fallback} tabIndex={-1}>
        Synthetic owner {lease.identity.ownerId}, generation {lease.identity.generation}
      </h3>
      <HookFormText control={control} name="draft" label="Private synthetic draft" />
      <p aria-label="Private synthetic result">Result: {result || 'none'}</p>
      <p aria-label="Private selection">Selection: {selection}</p>
      <ActionButton
        label="Select synthetic point"
        variant="secondary"
        onActivate={() => setSelection('point-A')}
      />
      <ActionButton
        label="Queue delayed private callback"
        variant="secondary"
        onActivate={() =>
          queue(
            lease.guard(() => {
              setResult('old synthetic response');
              setNotice('Old synthetic notice');
            }),
          )
        }
      />
      <ActionButton
        label="Show private synthetic notice"
        variant="secondary"
        onActivate={() => setNotice('Private synthetic notice')}
      />
      <button
        type="button"
        ref={trigger}
        className="pt-action"
        data-variant="secondary"
        onClick={() => setOpen(true)}
      >
        Open private synthetic overlay
      </button>
      {notice && <Toast text={notice} onDismiss={() => setNotice('')} />}
      <ActionButton
        label="Simulate ordinary failure"
        variant="secondary"
        onActivate={() => setFailure(true)}
      />
      {failure && <SafeFailurePanel kind="unavailable" />}
      <ActionButton
        label="Simulate revision conflict"
        variant="secondary"
        onActivate={() => setConflict(true)}
      />
      {conflict && (
        <RevisionConflictPanel
          draftSummary={getValues('draft')}
          savedSummary="Synthetic canonical description"
          savedRevision="42"
          differences={['Description was changed by another synthetic client.']}
          onReview={() => setNotice('Review the latest description; draft is unchanged.')}
          onDiscard={() => {
            reset({ draft: '' });
            setConflict(false);
          }}
        />
      )}
      <ActionButton
        label="Simulate uncertain write"
        variant="secondary"
        onActivate={() => setUncertain(true)}
      />
      {uncertain && (
        <UncertainWritePanel
          onReconcile={() =>
            setNotice('Synthetic operation remains pending. No new submission was made.')
          }
        />
      )}
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Private synthetic overlay"
        description="This presentation is removed on generation replacement."
        returnFocusRef={trigger}
        fallbackFocusRef={fallback}
        canRestoreFocus={lease.isCurrent}
      >
        <p>Private synthetic content.</p>
      </Dialog>
    </div>
  );
}
export function ScopeGallery() {
  const [controller] = useState(() =>
    createGenerationController({ ownerId: 'A', generation: '1' }),
  );
  const generation = useRef(1),
    queued = useRef<(() => boolean) | null>(null);
  const [delivery, setDelivery] = useState('none');
  return (
    <Surface title="Synthetic private-scope and write feedback">
      <div className="pt-inline">
        <ActionButton
          label="Replace scope with B"
          variant="secondary"
          onActivate={() =>
            controller.replace({ ownerId: 'B', generation: String(++generation.current) })
          }
        />
        <ActionButton
          label="Replace scope with new A generation"
          variant="secondary"
          onActivate={() =>
            controller.replace({ ownerId: 'A', generation: String(++generation.current) })
          }
        />
        <ActionButton
          label="Clear synthetic private scope"
          variant="secondary"
          onActivate={() => controller.replace(null)}
        />
        <ActionButton
          label="Deliver delayed synthetic callback"
          variant="secondary"
          onActivate={() => {
            setDelivery(queued.current?.() ? 'accepted' : 'discarded');
            queued.current = null;
          }}
        />
      </div>
      <p aria-label="Delayed callback result">Delayed callback: {delivery}</p>
      <OwnerGenerationBoundary
        controller={controller}
        fallback={<p>No private synthetic owner.</p>}
      >
        <PrivateExample
          queue={(callback) => {
            queued.current = callback;
          }}
        />
      </OwnerGenerationBoundary>
    </Surface>
  );
}
