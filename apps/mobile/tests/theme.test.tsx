import { jest, test, expect, afterEach } from '@jest/globals';
import * as Native from 'react-native';
import { Text } from 'react-native';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react-native';
import {
  ThemeProvider,
  ThemePreference,
  useTheme,
  useThemeStyles,
} from '../src/theme/ThemeProvider';
import { createThemePreference, type ThemePreferenceAdapter } from '../src/theme/preference';
import { nativeThemeStyles } from '../src/theme/styles';
afterEach(() => {
  jest.restoreAllMocks();
});
function Probe() {
  const { mode, resolved } = useTheme();
  const styles = useThemeStyles();
  return (
    <>
      <Text testID="theme" style={styles.body}>
        {mode + ':' + resolved}
      </Text>
      <ThemePreference />
    </>
  );
}
const deferred = <T,>() => {
  let resolve: ((value: T) => void) | undefined;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return {
    promise,
    resolve: (value: T) => {
      if (!resolve) throw Error('Missing resolver');
      resolve(value);
    },
  };
};
test('rendered System follows live OS; explicit mode survives OS changes and emits no requests', async () => {
  let os: 'light' | 'dark' | 'unspecified' = 'dark';
  jest.spyOn(Native, 'useColorScheme').mockImplementation(() => os);
  const save = jest.fn<ThemePreferenceAdapter['save']>(async () => {});
  const adapter: ThemePreferenceAdapter = { load: async () => 'system', save };
  const view = render(
    <ThemeProvider preference={adapter}>
      <Probe />
    </ThemeProvider>,
  );
  await waitFor(() => expect(screen.getByTestId('theme').props.children).toBe('system:dark'));
  fireEvent.press(screen.getByRole('radio', { name: 'Appearance: light' }));
  os = 'dark';
  view.rerender(
    <ThemeProvider preference={adapter}>
      <Probe />
    </ThemeProvider>,
  );
  expect(screen.getByTestId('theme').props.children).toBe('light:light');
  expect(save).toHaveBeenCalledWith('light');
  fireEvent.press(screen.getByRole('radio', { name: 'Appearance: system' }));
  os = 'light';
  view.rerender(
    <ThemeProvider preference={adapter}>
      <Probe />
    </ThemeProvider>,
  );
  expect(screen.getByTestId('theme').props.children).toBe('system:light');
  os = 'unspecified';
  view.rerender(
    <ThemeProvider preference={adapter}>
      <Probe />
    </ThemeProvider>,
  );
  expect(screen.getByTestId('theme').props.children).toBe('system:light');
  expect(screen.getByTestId('theme').props.allowFontScaling).not.toBe(false);
  expect(fetch).not.toHaveBeenCalled();
});
test('a delayed preference read cannot overwrite a newer user choice', async () => {
  const read = deferred<'dark'>();
  render(
    <ThemeProvider preference={{ load: () => read.promise, save: async () => {} }}>
      <Probe />
    </ThemeProvider>,
  );
  fireEvent.press(screen.getByRole('radio', { name: 'Appearance: light' }));
  await act(async () => {
    read.resolve('dark');
    await read.promise;
  });
  expect(screen.getByTestId('theme').props.children).toBe('light:light');
});
test('unavailable preference read/write leaves presentation usable; unmount fences pending read', async () => {
  const view = render(
    <ThemeProvider
      preference={{
        load: async () => {
          throw Error('Unavailable');
        },
        save: async () => {
          throw Error('Unavailable');
        },
      }}
    >
      <Probe />
    </ThemeProvider>,
  );
  await act(async () => {});
  fireEvent.press(screen.getByRole('radio', { name: 'Appearance: dark' }));
  await act(async () => {});
  expect(screen.getByTestId('theme').props.children).toBe('dark:dark');
  view.unmount();
  const read = deferred<'dark'>();
  const pending = render(
    <ThemeProvider preference={{ load: () => read.promise, save: async () => {} }}>
      <Probe />
    </ThemeProvider>,
  );
  pending.unmount();
  await act(async () => {
    read.resolve('dark');
    await read.promise;
  });
  expect(fetch).not.toHaveBeenCalled();
});
test('storage writes contain only a namespaced enum and serialize competing choices', async () => {
  const writes: string[] = [];
  const first = deferred<void>();
  let calls = 0;
  const adapter = createThemePreference(
    {
      getItem: async () => 'not-a-theme',
      setItem: async (key, value) => {
        writes.push(key + '=' + value);
        if (++calls === 1) await first.promise;
      },
    },
    'foundation',
  );
  expect(await adapter.load()).toBe('system');
  const a = adapter.save('dark'),
    b = adapter.save('light');
  await act(async () => {});
  expect(writes).toEqual(['pt.mobile.foundation.theme.v1=dark']);
  first.resolve();
  await Promise.all([a, b]);
  expect(writes).toEqual([
    'pt.mobile.foundation.theme.v1=dark',
    'pt.mobile.foundation.theme.v1=light',
  ]);
});
test('failed enum writes do not poison subsequent preference updates', async () => {
  let calls = 0;
  const adapter = createThemePreference(
    {
      getItem: async () => {
        throw Error('offline');
      },
      setItem: async () => {
        if (++calls === 1) throw Error('offline');
      },
    },
    'foundation',
  );
  expect(await adapter.load()).toBe('system');
  await expect(adapter.save('dark')).rejects.toThrow('offline');
  await expect(adapter.save('light')).resolves.toBeUndefined();
});
test('native mapping uses numeric targets, responsive insets and scalable type', () => {
  expect(nativeThemeStyles('light', 320).content.padding).toBe(16);
  expect(nativeThemeStyles('dark', 640).content.padding).toBe(24);
  expect(nativeThemeStyles('dark', 1024).content.padding).toBe(32);
  const style = nativeThemeStyles('dark', 320);
  expect(style.choice.minHeight).toBe(48);
  expect(style.body.fontSize).toBe(16);
  expect(style.body.lineHeight).toBe(24);
  expect(style.body.fontFamily).toBeUndefined();
  expect(style.safeArea.backgroundColor).toBe('#0F172A');
});
