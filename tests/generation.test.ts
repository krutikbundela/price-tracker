import { describe, expect, it } from 'vitest';
import { createGenerationController } from '../apps/web/src/scope/generation.js';
describe('owner generation fencing', () => {
  it('fences before abort handlers and discards delayed A work for B and new A', () => {
    const controller = createGenerationController({ ownerId: 'A', generation: 'first' });
    const values: string[] = [];
    const old = controller.capture();
    const callback = old.guard((value: string) => values.push(value));
    old.signal.addEventListener('abort', () => {
      callback('abort-handler');
    });
    controller.replace({ ownerId: 'B', generation: 'second' });
    expect(callback('late-A')).toBe(false);
    expect(old.signal.aborted).toBe(true);
    controller.replace({ ownerId: 'A', generation: 'third' });
    expect(callback('late-same-owner')).toBe(false);
    expect(controller.capture().guard((value: string) => values.push(value))('current')).toBe(true);
    expect(values).toEqual(['current']);
  });
  it('keeps a live generation stable and rejects retired identities and unsigned work', () => {
    const controller = createGenerationController({ ownerId: 'A', generation: 'first' });
    const old = controller.capture();
    const snapshot = controller.getSnapshot();
    controller.replace({ ownerId: 'A', generation: 'first' });
    expect(controller.getSnapshot()).toBe(snapshot);
    expect(old.isCurrent()).toBe(true);
    controller.replace(null);
    expect(old.isCurrent()).toBe(false);
    expect(() => controller.capture()).toThrow('No active');
    expect(() => controller.replace({ ownerId: 'A', generation: 'first' })).toThrow('Retired');
    expect(() => controller.replace({ ownerId: '', generation: 'next' })).toThrow('Bounded');
  });
  it('unsubscribes presentation listeners without reviving old work', () => {
    const controller = createGenerationController();
    let calls = 0;
    const off = controller.subscribe(() => calls++);
    controller.replace({ ownerId: 'A', generation: 'first' });
    off();
    controller.replace(null);
    expect(calls).toBe(1);
  });
  it('uses distinct remount identities across controllers and bounds retired-generation memory', () => {
    const first = createGenerationController({ ownerId: 'A', generation: 'same' });
    const second = createGenerationController({ ownerId: 'A', generation: 'same' });
    expect(first.getSnapshot()?.serial).not.toBe(second.getSnapshot()?.serial);
    for (let index = 0; index < 4095; index++)
      first.replace({ ownerId: 'A', generation: String(index) });
    const lease = first.capture();
    expect(() => first.replace({ ownerId: 'B', generation: 'overflow' })).toThrow('exhausted');
    expect(lease.isCurrent()).toBe(false);
    expect(first.getSnapshot()).toBeNull();
  });
});
