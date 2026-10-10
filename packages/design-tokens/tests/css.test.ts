import { describe, it, expect } from 'vitest';
import { generateCss, emitDeclarations, assertCssCurrent } from '../scripts/generate.js';
import { themes } from '../src/index.js';
describe('deterministic CSS', () => {
  it('emits correct rem/px/ms/ratio and chart values without runtime imports', () => {
    const css = generateCss();
    expect(generateCss()).toBe(css);
    for (const text of [
      '--pt-space-0_5: 0.125rem',
      '--pt-border-width-default: 1px',
      '--pt-breakpoint-medium: 640px',
      '--pt-type-body-lineHeight: 1.5',
      '--pt-motion-duration-standard: 180ms',
      '--pt-chart-series-8: #67E8F9',
    ])
      expect(css).toContain(text);
    expect(() => assertCssCurrent(css)).not.toThrow();
    expect(() => assertCssCurrent(css.replace('#67E8F9', '#000000'))).toThrow('drift');
  });
  it('refuses collisions, incomplete roles, nonfinite values and wrong units', () => {
    expect(() =>
      emitDeclarations({ 'a.b': { value: 0, unit: 'raw' }, 'a-b': { value: 1, unit: 'raw' } }),
    ).toThrow('collision');
    expect(() => generateCss({ light: {}, dark: themes.dark })).toThrow('roles');
    expect(() => emitDeclarations({ a: { value: Infinity, unit: 'px' } })).toThrow('numeric');
    expect(() => emitDeclarations({ a: { value: '1rem', unit: 'px' } })).toThrow('Numeric');
    expect(() => emitDeclarations({ a: { value: 'x; color:red', unit: 'raw' } })).toThrow('CSS');
  });
});
