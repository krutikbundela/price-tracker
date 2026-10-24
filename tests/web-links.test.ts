import { describe, it, expect } from 'vitest';
import { validateLinkDestination } from '../apps/web/src/components/ui/link-destination.js';

describe('navigation boundary', () => {
  it('refuses arbitrary schemes, credentials, local targets and unapproved app returns', () => {
    for (const href of [
      'javascript:alert(1)',
      'data:text/html,unsafe',
      'http://example.com',
      'https://user:password@example.com',
      'https://127.0.0.1/',
      'https://localhost/',
      '//example.com',
      'https://example.com/#secret',
    ])
      expect(() => validateLinkDestination({ kind: 'external', href })).toThrow();
    for (const path of [
      '//evil.example',
      '/sign-in?proof=secret',
      '/app/../sign-in',
      'https://evil.example',
      '/unknown',
    ])
      expect(() => validateLinkDestination({ kind: 'internal', path })).toThrow();
    expect(validateLinkDestination({ kind: 'internal', path: '/app/catalog' })).toBe(
      '/app/catalog',
    );
    expect(
      validateLinkDestination({ kind: 'external', href: 'https://example.invalid/product' }),
    ).toBe('https://example.invalid/product');
  });
});
