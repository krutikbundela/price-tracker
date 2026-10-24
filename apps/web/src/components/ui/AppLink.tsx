import { validateLinkDestination, type LinkDestination } from './link-destination.js';
export function AppLink({ label, destination }: { label: string; destination: LinkDestination }) {
  if (!label.trim()) throw Error('Link label required');
  const external = destination.kind === 'external';
  return (
    <a
      href={validateLinkDestination(destination)}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      referrerPolicy="no-referrer"
    >
      {label}
      {external && <span> (external, opens in new tab)</span>}
    </a>
  );
}
