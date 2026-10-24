import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import * as RadixAlert from '@radix-ui/react-alert-dialog';

type FocusRef = RefObject<HTMLElement | null>;
type DialogBase = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  returnFocusRef?: FocusRef;
  fallbackFocusRef: FocusRef;
  canRestoreFocus?: () => boolean;
};
const locks = new WeakMap<HTMLElement, { count: number; owned: boolean }>();
function useScrollLock(open: boolean) {
  useLayoutEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const lock = locks.get(root) ?? {
      count: 0,
      owned: !root.classList.contains('pt-dialog-scroll-lock'),
    };
    lock.count++;
    locks.set(root, lock);
    root.classList.add('pt-dialog-scroll-lock');
    return () => {
      lock.count--;
      if (!lock.count) {
        if (lock.owned) root.classList.remove('pt-dialog-scroll-lock');
        locks.delete(root);
      }
    };
  }, [open]);
}
function focusAvailable(ref: FocusRef | undefined): boolean {
  const target = ref?.current;
  if (
    !target?.isConnected ||
    !target.getClientRects().length ||
    target.closest('[hidden], [inert], [aria-hidden="true"]') ||
    target.matches(':disabled,[aria-disabled="true"]')
  )
    return false;
  target.focus();
  return document.activeElement === target;
}
function restoreFocus(event: Event, props: DialogBase) {
  event.preventDefault();
  if (props.canRestoreFocus && !props.canRestoreFocus()) return;
  if (!focusAvailable(props.returnFocusRef)) focusAvailable(props.fallbackFocusRef);
}

export function Dialog(props: DialogBase & { children: ReactNode; initialFocusRef?: FocusRef }) {
  const title = useRef<HTMLHeadingElement>(null);
  useScrollLock(props.open);
  return (
    <RadixDialog.Root open={props.open} onOpenChange={props.onOpenChange} modal>
      <RadixDialog.Portal>
        <div className="pt-dialog-layer">
          {/* Compiled scrim/scroll lock replaces Overlay's injected stylesheet. */}
          <div className="pt-dialog-scrim" aria-hidden="true" />
          <RadixDialog.Content
            className="pt-dialog-content pt-stack"
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              if (!focusAvailable(props.initialFocusRef)) focusAvailable(title);
            }}
            onCloseAutoFocus={(event) => restoreFocus(event, props)}
          >
            <RadixDialog.Title asChild>
              <h2 ref={title} tabIndex={-1}>
                {props.title}
              </h2>
            </RadixDialog.Title>
            <RadixDialog.Description>{props.description}</RadixDialog.Description>
            {props.children}
            <RadixDialog.Close type="button" className="pt-action" data-variant="secondary">
              Close presentation
            </RadixDialog.Close>
          </RadixDialog.Content>
        </div>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export type OperationState = 'idle' | 'pending' | 'uncertain' | 'failed';
export function ConfirmDialog(
  props: DialogBase & {
    affectedResource: string;
    consequence: string;
    confirmLabel: string;
    cancelLabel: string;
    operation: OperationState;
    onConfirm: () => void;
  },
) {
  const cancel = useRef<HTMLButtonElement>(null);
  const unavailable = props.operation === 'pending' || props.operation === 'uncertain';
  useScrollLock(props.open);
  return (
    <RadixAlert.Root open={props.open} onOpenChange={props.onOpenChange}>
      <RadixAlert.Portal>
        <div className="pt-dialog-layer">
          <div className="pt-dialog-scrim" aria-hidden="true" />
          <RadixAlert.Content
            className="pt-dialog-content pt-stack"
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              focusAvailable(cancel);
            }}
            onCloseAutoFocus={(event) => restoreFocus(event, props)}
          >
            <RadixAlert.Title>{props.title}</RadixAlert.Title>
            <RadixAlert.Description>
              {props.description} {props.affectedResource}: {props.consequence}
            </RadixAlert.Description>
            {unavailable && (
              <p>
                {props.operation === 'pending'
                  ? 'Submitted work is pending.'
                  : 'Submission outcome is uncertain; reconcile before another attempt.'}{' '}
                Closing this presentation does not cancel submitted work.
              </p>
            )}
            {props.operation === 'failed' && (
              <p>The operation failed. Review before a deliberate new attempt.</p>
            )}
            <div className="pt-inline">
              <RadixAlert.Cancel
                ref={cancel}
                type="button"
                className="pt-action"
                data-variant="secondary"
              >
                {unavailable ? 'Close presentation' : props.cancelLabel}
              </RadixAlert.Cancel>
              <RadixAlert.Action
                type="button"
                className="pt-action"
                data-variant="destructive"
                aria-disabled={unavailable || undefined}
                aria-busy={props.operation === 'pending' || undefined}
                onClick={(event) => {
                  if (unavailable) event.preventDefault();
                  else props.onConfirm();
                }}
              >
                {props.confirmLabel}
              </RadixAlert.Action>
            </div>
          </RadixAlert.Content>
        </div>
      </RadixAlert.Portal>
    </RadixAlert.Root>
  );
}
