import { useLayoutEffect, useRef, type ReactNode } from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { ActionButton } from './ActionButton.js';

function validateIds(items: readonly { id: string; label: string }[]) {
  const ids = new Set<string>();
  for (const item of items) {
    if (!item.id.trim() || !item.label.trim() || ids.has(item.id))
      throw Error('Navigation requires unique stable IDs and labels');
    ids.add(item.id);
  }
}

export function Tabs(props: {
  label: string;
  selectedId: string;
  tabs: readonly { id: string; label: string; panel: ReactNode; disabled?: boolean }[];
  onSelect: (id: string) => void;
}) {
  validateIds(props.tabs);
  if (!props.tabs.some((tab) => tab.id === props.selectedId && !tab.disabled))
    throw Error('Selected tab must be available');
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const focusedPanel = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (focusedPanel.current && focusedPanel.current !== props.selectedId) {
      focusedPanel.current = null;
      triggers.current.get(props.selectedId)?.focus();
    }
  }, [props.selectedId]);
  return (
    <RadixTabs.Root value={props.selectedId} onValueChange={props.onSelect} activationMode="manual">
      <RadixTabs.List aria-label={props.label} className="pt-tab-list">
        {props.tabs.map((tab) => (
          <RadixTabs.Trigger
            key={tab.id}
            value={tab.id}
            disabled={tab.disabled}
            className="pt-action pt-tab"
            data-variant="secondary"
            ref={(element) => {
              if (element) triggers.current.set(tab.id, element);
              else triggers.current.delete(tab.id);
            }}
          >
            {tab.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {props.tabs.map((tab) => (
        <RadixTabs.Content
          key={tab.id}
          value={tab.id}
          className="pt-tab-panel pt-stack"
          onFocusCapture={() => {
            focusedPanel.current = tab.id;
          }}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) focusedPanel.current = null;
          }}
        >
          {tab.panel}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  );
}

export function ActionMenu(props: {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: readonly { id: string; label: string; disabled?: boolean }[];
  onSelect: (id: string) => void;
}) {
  validateIds(props.actions);
  return (
    // Nonmodal menu avoids scroll-lock stylesheet injection; Radix owns dismissal and focus.
    <Dropdown.Root open={props.open} onOpenChange={props.onOpenChange} modal={false}>
      <Dropdown.Trigger className="pt-action" data-variant="secondary">
        {props.label}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <section aria-label={props.label + ' commands'}>
          <Dropdown.Content
            aria-label={props.label}
            className="pt-menu pt-stack"
            sideOffset={4}
            collisionPadding={16}
          >
            {props.actions.map((action) => (
              <Dropdown.Item
                key={action.id}
                className="pt-menu-item"
                disabled={action.disabled ?? false}
                onSelect={() => props.onSelect(action.id)}
              >
                {action.label}
              </Dropdown.Item>
            ))}
          </Dropdown.Content>
        </section>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

export function PaginationControls(props: {
  scopeLabel: string;
  pending: boolean;
  nextCursor: string | null;
  previous?: { label: string; onActivate: () => void };
  onNext: (cursor: string) => void;
}) {
  if (props.nextCursor === '') throw Error('Empty cursor is not a next page');
  return (
    <nav aria-label={props.scopeLabel + ' pagination'} className="pt-stack">
      <p>
        {props.scopeLabel}
        {props.pending ? ' — Loading page…' : ''}
      </p>
      <div className="pt-inline">
        {props.previous && (
          <ActionButton
            label={props.previous.label}
            busy={props.pending}
            variant="secondary"
            onActivate={props.previous.onActivate}
          />
        )}
        <ActionButton
          label="Next page"
          variant="secondary"
          busy={props.pending}
          disabled={props.nextCursor === null}
          onActivate={() => {
            if (props.nextCursor !== null) props.onNext(props.nextCursor);
          }}
        />
      </div>
    </nav>
  );
}
