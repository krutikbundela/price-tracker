import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  themes,
  palette,
  colorAliases,
  resolveAliases,
  getChartSeries,
  resolveMode,
  typography,
  space,
  size,
  layout,
  breakpoint,
  border,
  radius,
  layer,
  elevation,
} from '../src/index.js';
const luminance = (hex: string) => {
  if (!/^#[A-Fa-f0-9]{6}$/.test(hex)) throw Error('Opaque color required');
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return (c[0] ?? 0) * 0.2126 + (c[1] ?? 0) * 0.7152 + (c[2] ?? 0) * 0.0722;
};
const contrast = (a: string, b: string) => {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
describe('canonical D21 tokens', () => {
  it('resolves aliases and refuses missing/cyclic references', () => {
    expect(resolveAliases({ a: 1, b: { alias: 'a' }, c: { alias: 'b' } })).toEqual({
      a: 1,
      b: 1,
      c: 1,
    });
    expect(() => resolveAliases({ a: { alias: 'b' } })).toThrow('Missing');
    expect(() => resolveAliases({ a: { alias: 'b' }, b: { alias: 'a' } })).toThrow('cycle');
    expect(new Set(Object.values(palette)).size).toBe(Object.keys(palette).length);
    expect(Object.keys(themes.light).sort()).toEqual(Object.keys(themes.dark).sort());
  });
  it('matches every documented base color pair independently', () => {
    const document = readFileSync('Documents/21_Design_Tokens.md', 'utf8');
    const pairs = [...document.matchAll(/\| `(color\.[^`]+)` \| `([^`]+)` \| `([^`]+)` \|/g)];
    expect(pairs.length).toBe(23);
    for (const [, role, light, dark] of pairs) {
      expect(themes.light[role as keyof typeof colorAliases]).toBe(light);
      expect(themes.dark[role as keyof typeof colorAliases]).toBe(dark);
    }
    expect(Object.keys(colorAliases)).toHaveLength(42);
    const statuses = [
      ...document.matchAll(
        /\| (Success|Warning|Error|Info|Neutral) \| `\.(background|foreground|border)` \| `([^`]+)` \| `([^`]+)` \|/g,
      ),
    ];
    expect(statuses).toHaveLength(15);
    for (const [, family, suffix, light, dark] of statuses) {
      const role = `color.status.${family?.toLowerCase()}.${suffix}` as keyof typeof colorAliases;
      expect(themes.light[role]).toBe(light);
      expect(themes.dark[role]).toBe(dark);
    }
    const records: Record<string, unknown> = { space, layout, breakpoint, border, radius, layer };
    const rows = [
      ...document.matchAll(
        /\| `((?:space|layout|breakpoint|border|radius|layer)\.[^`]+)` \| (\d+) \|/g,
      ),
    ];
    expect(rows.length).toBeGreaterThan(45);
    for (const [, path, number] of rows) {
      let actual: unknown = records;
      for (const part of (path ?? '').split('.'))
        actual = (actual as Record<string, unknown>)[part];
      expect(actual, path).toBe(Number(number));
    }
    const shadows = [...document.matchAll(/\| `elevation\.(\w+)` \| `([^`]+)` \| `([^`]+)` \|/g)];
    expect(shadows).toHaveLength(4);
    for (const [, level, light, dark] of shadows) {
      expect(elevation.web.light[level as keyof typeof elevation.web.light]).toBe(light);
      expect(elevation.web.dark[level as keyof typeof elevation.web.dark]).toBe(dark);
    }
    const types = [
      ...document.matchAll(/\| `type\.(\w+)` \| (\d+) \| (\d+) \| ([\d.]+) \| (\d+) \|/g),
    ];
    expect(types).toHaveLength(9);
    for (const [, name, size, lineHeight, ratio, weight] of types) {
      expect(typography[name as keyof typeof typography]).toEqual({
        size: Number(size),
        lineHeight: Number(lineHeight),
        ratio: Number(ratio),
        weight: Number(weight),
        letterSpacing: 0,
      });
    }
    const slots = [
      ...document.matchAll(
        /\| ([1-8]) \| `([^`]+)` \| `([^`]+)` \| (Solid|`[^`]+`) \| ([^|]+) \|/g,
      ),
    ];
    expect(slots).toHaveLength(8);
    for (const [theme, index] of [
      ['light', 2],
      ['dark', 3],
    ] as const) {
      expect(getChartSeries(theme).map((s) => s.color)).toEqual(slots.map((row) => row[index]));
    }
  });
  it('meets text/control/chart contrast in both themes', () => {
    for (const name of ['light', 'dark'] as const) {
      const colors = themes[name];
      for (const background of [
        'color.background.page',
        'color.background.surface',
        'color.background.raised',
      ] as const) {
        for (const text of [
          'color.text.primary',
          'color.text.secondary',
          'color.text.tertiary',
          'color.link',
        ] as const)
          expect(contrast(colors[text], colors[background])).toBeGreaterThanOrEqual(4.5);
        for (const border of ['color.border.control', 'color.focus'] as const)
          expect(contrast(colors[border], colors[background])).toBeGreaterThanOrEqual(3);
      }
      for (const family of ['action', 'destructive'] as const)
        for (const state of ['background', 'hover', 'pressed'] as const)
          expect(
            contrast(colors[`color.${family}.foreground`], colors[`color.${family}.${state}`]),
          ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(colors['color.selection.foreground'], colors['color.selection.background']),
      ).toBeGreaterThanOrEqual(4.5);
      for (const family of ['success', 'warning', 'error', 'info', 'neutral'] as const) {
        expect(
          contrast(
            colors[`color.status.${family}.foreground`],
            colors[`color.status.${family}.background`],
          ),
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrast(
            colors[`color.status.${family}.border`],
            colors[`color.status.${family}.background`],
          ),
        ).toBeGreaterThanOrEqual(3);
      }
      const series = getChartSeries(name);
      expect(series).toHaveLength(8);
      expect(new Set(series.map((s) => s.marker)).size).toBe(8);
      for (const series of getChartSeries(name))
        expect(contrast(series.color, colors['color.background.surface'])).toBeGreaterThanOrEqual(
          3,
        );
    }
  });
  it('preserves documented native numbers and theme intent', () => {
    expect(space['0_5']).toBe(2);
    expect(size.native.target.minimum).toBe(48);
    expect(size.web.target.minimum).toBe(44);
    expect(typography.priceLarge).toMatchObject({ size: 32, lineHeight: 40, ratio: 1.25 });
    expect(resolveMode('dark', 'light')).toBe('dark');
    expect(resolveMode('system', 'dark')).toBe('dark');
    expect(resolveMode('system', null)).toBe('light');
  });
});
