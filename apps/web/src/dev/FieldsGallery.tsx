import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Surface } from '../components/layout/Surface.js';
import { ActionButton } from '../components/ui/ActionButton.js';
import { ErrorSummary, SwitchField, TextInput } from '../components/ui/Fields.js';
import { HookFormText, HookFormSelect, HookFormBoolean } from '../components/ui/HookFormFields.js';

// Local synthetic validation only: no endpoint or authoritative product schema.
const schema = z.object({
  draftLabel: z.string().min(1, 'Enter a synthetic label.'),
  category: z.string().min(1, 'Choose a synthetic option.'),
  accepted: z.boolean().refine((value) => value, 'Acknowledge this synthetic example.'),
  enabled: z.boolean(),
});
type Values = z.infer<typeof schema>;
const defaults: Values = { draftLabel: '', category: '', accepted: false, enabled: false };
export function FieldsGallery() {
  const form = useForm<Values>({
    defaultValues: defaults,
    resolver: zodResolver(schema),
    // Deliberate validation keeps error geometry stable during pointer activation.
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    shouldFocusError: true,
  });
  const { errors, dirtyFields } = form.formState;
  const submitting = useRef(false),
    composing = useRef(false);
  const [pending, setPending] = useState(false);
  const [snapshot, setSnapshot] = useState<Values | null>(null);
  const [count, setCount] = useState(0);
  const [immediate, setImmediate] = useState(false);
  const [switchPending, setSwitchPending] = useState(false);
  const summary = (
    [
      ['draftLabel', 'synthetic-label', 'Synthetic label'],
      ['category', 'synthetic-option', 'Synthetic option'],
      ['accepted', 'synthetic-acknowledgement', 'Synthetic acknowledgement'],
    ] as const
  ).flatMap(([name, id, label]) => {
    const message = errors[name]?.message;
    return message ? [{ id, label, message }] : [];
  });
  return (
    <Surface title="Synthetic field composition">
      <form
        className="pt-stack"
        aria-label="Synthetic controlled form"
        noValidate
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={() => {
          composing.current = false;
        }}
        onSubmit={(event) => {
          event.preventDefault();
          if (submitting.current || composing.current) return;
          submitting.current = true;
          void form.handleSubmit(
            (values) => {
              setSnapshot({ ...values });
              setCount((n) => n + 1);
              setPending(true);
            },
            () => {
              submitting.current = false;
            },
          )(event);
        }}
      >
        <ErrorSummary errors={summary} />
        <HookFormText
          control={form.control}
          name="draftLabel"
          id="synthetic-label"
          label="Synthetic label"
          required
          description="Local draft only; paste, autofill and composition are not truncated."
          readOnly={pending}
          autoComplete="off"
        />
        <HookFormSelect
          control={form.control}
          name="category"
          id="synthetic-option"
          label="Synthetic option"
          required
          disabled={pending}
          options={[
            { id: 'a', label: 'Synthetic option A' },
            { id: 'b', label: 'Synthetic option B' },
          ]}
        />
        <HookFormBoolean
          control={form.control}
          name="accepted"
          id="synthetic-acknowledgement"
          label="Synthetic acknowledgement"
          required
          disabled={pending}
        />
        <HookFormBoolean
          control={form.control}
          name="enabled"
          label="Synthetic draft switch"
          kind="switch"
          description="Draft only until explicit submission."
          disabled={pending}
        />
        <ActionButton type="submit" label="Submit local fields" busy={pending} />
      </form>
      <p>Dirty synthetic fields: {Object.keys(dirtyFields).length}</p>
      <TextInput
        label="A deliberately long synthetic field label that remains complete at narrow widths and enlarged text"
        value="Synthetic read-only text"
        readOnly
        onValueChange={() => {}}
        description="No live data or secret is present in this example."
      />
      <ActionButton
        label="Simulate safe refresh"
        variant="secondary"
        disabled={pending}
        onActivate={() =>
          form.reset(
            { ...defaults, draftLabel: 'Refreshed synthetic label', category: 'b' },
            { keepDirtyValues: true },
          )
        }
      />
      <ActionButton
        label="Simulate field error"
        variant="secondary"
        disabled={pending}
        onActivate={() =>
          form.setError(
            'draftLabel',
            { type: 'server', message: 'Synthetic field failure; correct this label.' },
            { shouldFocus: true },
          )
        }
      />
      <ActionButton
        label="Finish local field operation"
        variant="secondary"
        onActivate={() => {
          submitting.current = false;
          setPending(false);
        }}
      />
      <p>Local field submissions: {count}. No save request is sent.</p>
      {snapshot && (
        <p aria-label="Synthetic submitted snapshot">
          Local snapshot: {snapshot.draftLabel}; {snapshot.category}; acknowledged{' '}
          {String(snapshot.accepted)}; enabled {String(snapshot.enabled)}.
        </p>
      )}
      <SwitchField
        label="Synthetic canonical switch"
        checked={immediate}
        busy={switchPending}
        description="Canonical value stays unchanged until local confirmation."
        onValueChange={() => setSwitchPending(true)}
      />
      <ActionButton
        label="Confirm local switch result"
        variant="secondary"
        onActivate={() => {
          if (switchPending) setImmediate((value) => !value);
          setSwitchPending(false);
        }}
      />
    </Surface>
  );
}
