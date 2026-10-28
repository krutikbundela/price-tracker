export interface NativeLifecycle {
  current(): string | null;
  subscribe(event: 'change' | 'blur' | 'focus', listener: (state?: string) => void): () => void;
}
export interface LifecycleController {
  suspend(): unknown;
  resume(): Promise<void>;
}
export function attachNativeAuthLifecycle(
  controller: LifecycleController,
  source: NativeLifecycle,
) {
  let attached = true,
    active = false,
    epoch = 0;
  function suspend() {
    if (!attached) return;
    active = false;
    epoch++;
    controller.suspend();
  }
  function resume() {
    if (!attached || active || source.current() !== 'active') return;
    active = true;
    const expected = ++epoch;
    void controller.resume().catch(() => {
      if (attached && expected === epoch) suspend();
    });
  }
  const disposers = [
    source.subscribe('change', (state) => (state === 'active' ? resume() : suspend())),
    source.subscribe('blur', suspend),
    source.subscribe('focus', resume),
  ];
  // Attachment never trusts prior memory/storage as online identity.
  controller.suspend();
  resume();
  return () => {
    attached = false;
    for (const dispose of disposers) dispose();
    controller.suspend();
  };
}
