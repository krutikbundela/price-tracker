import { describe, it, expect } from 'vitest';
import { createThemeStore, type ThemeEnvironment } from '../apps/web/src/theme/store.js';
describe('device-local web theme', () => {
  it('tracks explicit/System and cross-tab preferences; cleans subscriptions', () => {
    let stored: unknown = 'bad',
      os: 'light' | 'dark' = 'dark',
      applied = '';
    let osChange = () => {},
      storageChange = () => {};
    let subscriptions = 0;
    const env: ThemeEnvironment = {
      read: () => stored,
      write: (m) => {
        stored = m;
      },
      system: () => os,
      apply: (t) => {
        applied = t;
      },
      subscribeSystem: (f) => {
        osChange = f;
        subscriptions++;
        return () => {
          subscriptions--;
        };
      },
      subscribeStorage: (f) => {
        storageChange = f;
        subscriptions++;
        return () => {
          subscriptions--;
        };
      },
    };
    const store = createThemeStore(env);
    const stop = store.start();
    expect(applied).toBe('dark');
    expect(store.getSnapshot().mode).toBe('system');
    store.setMode('light');
    osChange();
    expect(applied).toBe('light');
    expect(stored).toBe('light');
    store.setMode('system');
    os = 'light';
    osChange();
    expect(applied).toBe('light');
    stored = 'dark';
    storageChange();
    expect(store.getSnapshot()).toEqual({ mode: 'dark', resolved: 'dark' });
    stop();
    stop();
    expect(subscriptions).toBe(0);
  });
  it('survives unavailable storage and OS without blocking memory choices', () => {
    let applied = '';
    const refuse = () => {
      throw Error('blocked');
    };
    const store = createThemeStore({
      read: refuse,
      write: refuse,
      system: refuse,
      apply: (t) => {
        applied = t;
      },
      subscribeSystem: () => () => {},
      subscribeStorage: () => () => {},
    });
    const stop = store.start();
    expect(store.getSnapshot()).toEqual({ mode: 'system', resolved: 'light' });
    store.setMode('dark');
    expect(applied).toBe('dark');
    stop();
  });
});
