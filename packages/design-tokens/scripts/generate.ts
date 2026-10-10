import {
  colorAliases,
  themes,
  palette,
  fonts,
  typography,
  space,
  layout,
  breakpoint,
  size,
  border,
  radius,
  focus,
  layer,
  motion,
  elevation,
  chart,
  getChartSeries,
} from '../src/index.js';

export type CssValue = { value: string | number; unit: 'raw' | 'rem' | 'px' | 'ms' };
export function emitDeclarations(records: Readonly<Record<string, CssValue>>): string {
  const names = new Set<string>();
  return Object.entries(records)
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
    .map(([key, { value, unit }]) => {
      if (!/^[a-zA-Z0-9_.-]+$/.test(key)) throw Error('Invalid token identifier');
      const name = '--pt-' + key.replaceAll('.', '-');
      if (names.has(name)) throw Error('CSS name collision: ' + name);
      names.add(name);
      if (typeof value === 'number' && (!Number.isFinite(value) || value < 0))
        throw Error('Invalid numeric token');
      if (unit !== 'raw' && typeof value !== 'number') throw Error('Numeric unit required');
      const rendered =
        unit === 'rem'
          ? String(Number(value) / 16) + 'rem'
          : String(value) + (unit === 'raw' ? '' : unit);
      if (/[;{}\n\r]/.test(rendered)) throw Error('Invalid CSS value');
      return '  ' + name + ': ' + rendered + ';';
    })
    .join('\n');
}
function flatten(
  input: object,
  prefix: string,
  unit: CssValue['unit'],
  out: Record<string, CssValue>,
): void {
  for (const [key, value] of Object.entries(input)) {
    const path = prefix + '.' + key;
    if (typeof value === 'object') flatten(value as object, path, unit, out);
    else out[path] = { value: value as string | number, unit };
  }
}
export function generateCss(
  input: Readonly<Record<'light' | 'dark', Readonly<Record<string, string>>>> = themes,
): string {
  const common: Record<string, CssValue> = {};
  for (const [name, value, unit] of [
    ['palette', palette, 'raw'],
    ['space', space, 'rem'],
    ['layout', layout, 'rem'],
    ['breakpoint', breakpoint, 'px'],
    ['size', size.web, 'rem'],
    ['border', border, 'px'],
    ['radius', radius, 'rem'],
    ['layer', layer, 'raw'],
    ['motion.duration', motion.duration, 'ms'],
    ['motion.easing', motion.easing, 'raw'],
    ['font.weight', fonts.weight, 'raw'],
  ] as const)
    flatten(value, name, unit, common);
  common['font.sans'] = { value: fonts.sans, unit: 'raw' };
  common['font.code'] = { value: fonts.code, unit: 'raw' };
  for (const [name, record] of Object.entries(typography)) {
    common['type.' + name + '.size'] = { value: record.size, unit: 'rem' };
    common['type.' + name + '.lineHeight'] = { value: record.ratio, unit: 'raw' };
    common['type.' + name + '.weight'] = { value: record.weight, unit: 'raw' };
    common['type.' + name + '.letterSpacing'] = { value: record.letterSpacing, unit: 'rem' };
  }
  for (const name of ['width', 'offset'] as const)
    common['focus.' + name] = { value: focus[name], unit: 'px' };
  common['focus.color'] = { value: 'var(--pt-color-focus)', unit: 'raw' };
  for (const name of ['spinnerPeriod', 'reducedDuration'] as const)
    common['motion.' + name] = { value: motion[name], unit: 'ms' };
  flatten(chart, 'chart', 'raw', common);
  const blocks = (['light', 'dark'] as const).map((name) => {
    const colors = input[name];
    if (Object.keys(colors).sort().join() !== Object.keys(colorAliases).sort().join())
      throw Error('Missing or unknown theme roles');
    const records: Record<string, CssValue> = {};
    for (const [role, value] of Object.entries(colors)) records[role] = { value, unit: 'raw' };
    flatten(elevation.web[name], 'elevation', 'raw', records);
    for (const series of getChartSeries(name)) {
      records['chart.series.' + series.slot] = { value: series.color, unit: 'raw' };
      records['chart.series.' + series.slot + '.color'] = { value: series.color, unit: 'raw' };
      records['chart.series.' + series.slot + '.dash'] = {
        value: series.dash || 'none',
        unit: 'raw',
      };
      records['chart.series.' + series.slot + '.marker'] = { value: series.marker, unit: 'raw' };
    }
    return emitDeclarations(records);
  });
  return (
    '/* Generated from canonical D21 tokens. Run tokens:generate; do not edit. */\n:root {\n' +
    emitDeclarations(common) +
    '\n}\n:root, :root[data-theme="light"] {\n  color-scheme: light;\n' +
    blocks[0] +
    '\n}\n:root[data-theme="dark"] {\n  color-scheme: dark;\n' +
    blocks[1] +
    '\n}\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n    color-scheme: dark;\n' +
    blocks[1]
      ?.split('\n')
      .map((l) => '  ' + l)
      .join('\n') +
    '\n  }\n}\n'
  );
}
export function assertCssCurrent(actual: string): void {
  if (actual !== generateCss()) throw Error('Generated token drift; run tokens:generate');
}
