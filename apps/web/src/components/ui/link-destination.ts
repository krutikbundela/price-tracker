import { SafeUrl } from '@price-tracker/contracts';

// Navigation syntax only. External destinations must already be sanitized by
// the owning feature's DTO/policy boundary. This grants no collection authority.
const appPaths = new Set([
  '/',
  '/sign-in',
  '/sign-up',
  '/verify-email',
  '/recover-access',
  '/reset-password',
  '/app',
  '/app/dashboard',
  '/app/catalog',
  '/app/catalog/new',
  '/app/categories',
  '/app/alerts',
  '/app/alert-activity',
  '/app/settings/account',
  '/app/settings/security',
  '/app/settings/notifications',
  '/app/settings/display',
]);
export type LinkDestination =
  { kind: 'internal'; path: string } | { kind: 'external'; href: string };

export function validateLinkDestination(destination: LinkDestination): string {
  if (destination.kind === 'external') return SafeUrl.parse(destination.href);
  if (!appPaths.has(destination.path)) throw Error('Unapproved app navigation');
  return destination.path;
}
