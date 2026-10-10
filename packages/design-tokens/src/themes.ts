import { palette, colorAliases, chartSeries, type ColorRole } from './colors.js';
export type ThemeName = 'light' | 'dark';
export type ThemeMode = ThemeName | 'system';
export type AliasValue = string | number | { readonly alias: string };
export function resolveAliases(
  records: Readonly<Record<string, AliasValue>>,
): Readonly<Record<string, string | number>> {
  const result: Record<string, string | number> = {};
  const visiting = new Set<string>();
  const visit = (key: string): string | number => {
    if (Object.hasOwn(result, key)) return result[key] as string | number;
    if (visiting.has(key)) throw new Error('Token alias cycle: ' + key);
    const value = records[key];
    if (value === undefined) throw new Error('Missing token alias: ' + key);
    visiting.add(key);
    const resolved = typeof value === 'object' ? visit(value.alias) : value;
    visiting.delete(key);
    result[key] = resolved;
    return resolved;
  };
  for (const key of Object.keys(records)) visit(key);
  return Object.freeze(result);
}
export function resolveTheme(name: ThemeName): Readonly<Record<ColorRole, string>> {
  const records: Record<string, AliasValue> = {};
  for (const [key, value] of Object.entries(palette)) records['palette.' + key] = value;
  for (const [role, pair] of Object.entries(colorAliases))
    records[role] = { alias: 'palette.' + pair[name === 'light' ? 0 : 1] };
  const resolved = resolveAliases(records);
  const colors: Partial<Record<ColorRole, string>> = {};
  for (const role of Object.keys(colorAliases) as ColorRole[])
    colors[role] = String(resolved[role]);
  return Object.freeze(colors as Record<ColorRole, string>);
}
export const themes = Object.freeze({ light: resolveTheme('light'), dark: resolveTheme('dark') });
export function resolveMode(mode: ThemeMode, system: ThemeName | null): ThemeName {
  return mode === 'system' ? (system ?? 'light') : mode;
}
export function parseThemeMode(input: unknown): ThemeMode {
  return input === 'light' || input === 'dark' ? input : 'system';
}
export function getChartSeries(name: ThemeName) {
  return chartSeries.map((series) => ({
    ...series,
    color: palette[series.colors[name === 'light' ? 0 : 1]],
  }));
}
