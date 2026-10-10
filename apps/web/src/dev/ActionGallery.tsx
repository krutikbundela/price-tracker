import { useRef, useState } from 'react';
import { ActionButton } from '../components/ui/ActionButton.js';
import { IconButton } from '../components/ui/IconButton.js';
import { AppLink } from '../components/ui/AppLink.js';

export function ActionGallery() {
  const [count, setCount] = useState(0);
  const [pending, setPending] = useState(false);
  const [submits, setSubmits] = useState(0);
  const submitting = useRef(false);
  return (
    <section className="pt-stack" aria-labelledby="actions-heading">
      <h2 id="actions-heading">Synthetic action controls</h2>
      <ActionButton label="Keyboard intent" onActivate={() => setCount((n) => n + 1)} />
      <ActionButton
        label="Unavailable action"
        disabled
        onActivate={() => setCount((n) => n + 100)}
        describedBy="disabled-reason"
      />
      <p id="disabled-reason">This synthetic capability is unavailable.</p>
      <ActionButton
        label="Begin pending intent"
        busy={pending}
        onActivate={() => {
          setCount((n) => n + 1);
          setPending(true);
        }}
      />
      <ActionButton
        label="Finish local operation"
        variant="secondary"
        onActivate={() => setPending(false)}
      />
      <IconButton label="Add local intent" icon="+" onActivate={() => setCount((n) => n + 1)} />
      <ActionButton
        label="Synthetic destructive intent"
        variant="destructive"
        onActivate={() => setCount((n) => n + 1)}
      />
      <ActionButton
        label="A deliberately very long action label that must wrap without clipping at narrow widths"
        variant="subtle"
        size="compact"
        onActivate={() => setCount((n) => n + 1)}
      />
      <p aria-label="Action count" role="status">
        Action intents: {count}
      </p>
      <form
        aria-label="Synthetic submit controller"
        onSubmit={(event) => {
          event.preventDefault();
          if (submitting.current) return;
          submitting.current = true;
          setSubmits((n) => n + 1);
        }}
      >
        <ActionButton type="submit" label="Submit synthetic form" busy={submits > 0} />
      </form>
      <p>Form submissions: {submits}</p>
      <p>
        <AppLink label="Safe app entry" destination={{ kind: 'internal', path: '/' }} />
      </p>
      <p>
        <AppLink
          label="Synthetic external destination"
          destination={{ kind: 'external', href: 'https://example.invalid/synthetic' }}
        />
      </p>
    </section>
  );
}
