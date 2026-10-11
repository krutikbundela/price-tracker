import { useState } from 'react';
import { Tabs, ActionMenu, PaginationControls } from '../components/ui/Navigation.js';
import { Surface } from '../components/layout/Surface.js';
import { ActionButton } from '../components/ui/ActionButton.js';
export function NavigationGallery() {
  const [selected, setSelected] = useState('facts-id');
  const [open, setOpen] = useState(false);
  const [intent, setIntent] = useState('none');
  const [pending, setPending] = useState(false);
  const [last, setLast] = useState(false);
  const [reverse, setReverse] = useState(false);
  const tabs = [
    {
      id: 'facts-id',
      label: 'Synthetic facts',
      panel: (
        <button type="button" className="pt-action" onClick={() => setSelected('context-id')}>
          Switch panel locally
        </button>
      ),
    },
    {
      id: 'context-id',
      label: 'Synthetic context',
      panel: (
        <label>
          Context draft
          <input className="pt-input" aria-label="Synthetic context draft" />
        </label>
      ),
    },
    {
      id: 'unavailable-id',
      label: 'Unavailable synthetic view',
      disabled: true,
      panel: <p>Unavailable</p>,
    },
  ];
  return (
    <Surface title="Synthetic navigation and collections">
      <Tabs
        label="Synthetic local views"
        selectedId={selected}
        onSelect={setSelected}
        tabs={reverse ? [...tabs].reverse() : tabs}
      />
      <ActionButton
        label="Reorder synthetic tabs"
        variant="secondary"
        onActivate={() => setReverse(!reverse)}
      />
      <p aria-label="Selected stable tab">Selected ID: {selected}</p>
      <ActionMenu
        label="Synthetic secondary actions"
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: 'review-id', label: 'Review synthetic context' },
          { id: 'blocked-id', label: 'Unavailable synthetic action', disabled: true },
          { id: 'confirm-id', label: 'Request synthetic confirmation' },
        ]}
        onSelect={setIntent}
      />
      <p aria-label="Navigation intent">Intent: {intent}</p>
      <PaginationControls
        scopeLabel="Synthetic filtered items"
        pending={pending}
        nextCursor={last ? null : 'opaque-synthetic-next'}
        onNext={(cursor) => {
          setIntent(cursor);
          setPending(true);
        }}
      />
      <ActionButton
        label="Finish synthetic page"
        variant="secondary"
        onActivate={() => {
          setPending(false);
          setLast(true);
        }}
      />
    </Surface>
  );
}
