import { useState } from 'react';
import { Surface } from '../components/layout/Surface.js';
import { Stack } from '../components/layout/Stack.js';
import { ActionButton } from '../components/ui/ActionButton.js';
import {
  Notice,
  EmptyState,
  ErrorPanel,
  BusyIndicator,
  Skeleton,
  Toast,
} from '../components/feedback/Feedback.js';

type State = 'loading' | 'empty' | 'error' | 'stale' | 'success';
export function FeedbackGallery() {
  const [state, setState] = useState<State>('empty');
  const [toast, setToast] = useState(false);
  return (
    <Surface title="Synthetic layout and feedback">
      <label htmlFor="feedback-state">Feedback state</label>
      <select
        id="feedback-state"
        value={state}
        onChange={(event) => setState(event.target.value as State)}
      >
        {(['loading', 'empty', 'error', 'stale', 'success'] as const).map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
      {state === 'loading' && <Skeleton label="Loading synthetic records" count={3} />}
      {state === 'empty' && (
        <EmptyState
          title="No synthetic records"
          explanation="This empty state is distinct from a failed request."
          action={
            <ActionButton label="Create local example" onActivate={() => setState('success')} />
          }
        />
      )}
      {state === 'error' && (
        <ErrorPanel
          explanation="Synthetic request failed. No empty success or provider error body is substituted."
          onRetry={() => setState('loading')}
        />
      )}
      {state === 'stale' && (
        <Notice
          tone="warning"
          title="Synthetic content is stale"
          detail="A later check failed; the original observation age is retained."
        />
      )}
      {state === 'success' && (
        <Notice
          tone="success"
          title="Synthetic records available"
          detail={'Long nonsensitive wrapping input: ' + 'synthetic'.repeat(40)}
        />
      )}
      <Stack direction="horizontal">
        <ActionButton label="Show local notice" onActivate={() => setToast(true)} />
        <BusyIndicator label="Static synthetic progress example" />
      </Stack>
      {toast && (
        <Toast
          text="Synthetic local notice — dismiss explicitly."
          onDismiss={() => setToast(false)}
        />
      )}
      <Notice
        tone="error"
        title="Required remediation remains visible"
        detail="This persistent synthetic failure cannot disappear through an expiring toast."
      />
    </Surface>
  );
}
