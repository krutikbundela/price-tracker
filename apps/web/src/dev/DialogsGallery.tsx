import { useRef, useState } from 'react';
import { Dialog, ConfirmDialog, type OperationState } from '../components/ui/Dialog.js';
import { Surface } from '../components/layout/Surface.js';
import { TextInput } from '../components/ui/Fields.js';
import { ActionButton } from '../components/ui/ActionButton.js';

export function DialogsGallery() {
  const [open, setOpen] = useState(false),
    [confirm, setConfirm] = useState(false);
  const [mounted, setMounted] = useState(true),
    [long, setLong] = useState(false);
  const [draft, setDraft] = useState('');
  const [operation, setOperation] = useState<OperationState>('idle');
  const [intents, setIntents] = useState(0);
  const admitted = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null),
    confirmTrigger = useRef<HTMLButtonElement>(null),
    fallback = useRef<HTMLHeadingElement>(null);
  return (
    <Surface title="Synthetic dialogs and confirmation">
      <h3 tabIndex={-1} ref={fallback}>
        Synthetic overlay return point
      </h3>
      {mounted && (
        <button
          type="button"
          className="pt-action"
          data-variant="primary"
          ref={trigger}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          Open synthetic dialog
        </button>
      )}
      {!mounted && (
        <ActionButton label="Restore synthetic trigger" onActivate={() => setMounted(true)} />
      )}
      <button
        type="button"
        className="pt-action"
        data-variant="destructive"
        ref={confirmTrigger}
        aria-haspopup="dialog"
        aria-expanded={confirm}
        onClick={() => setConfirm(true)}
      >
        Open synthetic confirmation
      </button>
      <p aria-label="Confirmation intents">Confirmation intents: {intents}</p>
      {operation !== 'idle' && (
        <p role="status" aria-label="Synthetic submitted operation">
          Synthetic operation {operation}. Closing a presentation does not cancel submitted work.
        </p>
      )}
      <ActionButton
        label="Mark synthetic outcome uncertain"
        variant="secondary"
        onActivate={() => {
          if (admitted.current) setOperation('uncertain');
        }}
      />
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Synthetic draft dialog"
        description="Local draft only. No save or provider request occurs."
        returnFocusRef={trigger}
        fallbackFocusRef={fallback}
      >
        <TextInput label="Synthetic dialog draft" value={draft} onValueChange={setDraft} />
        <ActionButton
          label="Remove synthetic trigger"
          variant="secondary"
          onActivate={() => setMounted(false)}
        />
        <ActionButton
          label="Show long synthetic content"
          variant="secondary"
          onActivate={() => setLong(true)}
        />
        {long && <p>{'Long synthetic context that must remain scrollable. '.repeat(80)}</p>}
      </Dialog>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Confirm synthetic consequence"
        description="This example records one local intent only."
        affectedResource="Synthetic item"
        consequence="The controller retains the submitted operation after this presentation closes."
        confirmLabel="Confirm local intent"
        cancelLabel="Keep synthetic item"
        operation={operation}
        returnFocusRef={confirmTrigger}
        fallbackFocusRef={fallback}
        onConfirm={() => {
          if (admitted.current) return;
          admitted.current = true;
          setIntents((n) => n + 1);
          setOperation('pending');
        }}
      />
    </Surface>
  );
}
