import { text } from '@price-tracker/contracts';

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'error';
export interface StatusPresentation {
  label: string;
  tone: StatusTone;
}

// Presentation vocabulary, not endpoint schemas. Feature adapters validate their own DTOs.
// Held/invalidated quality and data-use permission stay separate from price eligibility.
export const statusRecords = {
  tracking: {
    active: { label: 'Tracking active', tone: 'info' },
    paused: { label: 'Tracking paused', tone: 'neutral' },
    needs_attention: { label: 'Tracking needs attention', tone: 'warning' },
    not_tracking: { label: 'Not tracking', tone: 'neutral' },
  },
  access: {
    permitted: { label: 'Data use permitted', tone: 'info' },
    blocked: { label: 'Data use blocked', tone: 'error' },
    unsupported: { label: 'Data use unsupported', tone: 'neutral' },
    unknown: { label: 'Data-use permission unknown', tone: 'neutral' },
  },
  quality: {
    accepted: { label: 'Accepted observation', tone: 'info' },
    availability_only: { label: 'Availability evidence only', tone: 'neutral' },
    held: { label: 'Observation held for review', tone: 'warning' },
    invalidated: { label: 'Observation invalidated', tone: 'error' },
    unknown: { label: 'Observation quality unknown', tone: 'neutral' },
  },
  availability: {
    available: { label: 'Store reported available', tone: 'info' },
    out_of_stock: { label: 'Store reported out of stock', tone: 'neutral' },
    unavailable: { label: 'Availability unavailable', tone: 'warning' },
    unknown: { label: 'Availability unknown', tone: 'neutral' },
    unsupported_conditional: { label: 'Conditional availability unsupported', tone: 'warning' },
  },
  freshness: {
    fresh: { label: 'Observation within its freshness window', tone: 'info' },
    stale: { label: 'Observation outdated', tone: 'warning' },
    unknown: { label: 'Observation age unknown', tone: 'neutral' },
    no_observation: { label: 'No observation recorded', tone: 'neutral' },
  },
  delivery: {
    pending: { label: 'Submission pending', tone: 'info' },
    deferred: { label: 'Submission deferred', tone: 'warning' },
    in_progress: { label: 'Submission in progress; outcome pending', tone: 'info' },
    provider_accepted: { label: 'Provider accepted submission', tone: 'info' },
    failed: { label: 'Submission failed', tone: 'error' },
    uncertain: { label: 'Submission outcome uncertain', tone: 'warning' },
    cancelled: { label: 'Pending submission cancelled', tone: 'neutral' },
    expired: { label: 'Submission opportunity expired', tone: 'neutral' },
  },
} as const satisfies Record<string, Record<string, StatusPresentation>>;

export type StatusDimension = keyof typeof statusRecords;
export type StatusState<D extends StatusDimension> = keyof (typeof statusRecords)[D];
export type TypedStatus = {
  [D in StatusDimension]: { dimension: D; state: StatusState<D>; provider?: string };
}[StatusDimension];

// The boundary accepts unknown values so a newer/malformed response cannot become success.
// Never echo unknown provider content, state values or inherited object properties.
export function resolveStatus(
  dimension: StatusDimension,
  state: unknown,
  provider?: string,
): StatusPresentation {
  const map: Record<string, StatusPresentation> = statusRecords[dimension];
  if (typeof state !== 'string' || !Object.hasOwn(map, state))
    return { label: 'Status unavailable (' + dimension + ')', tone: 'neutral' };
  const result = map[state];
  if (!result) return { label: 'Status unavailable (' + dimension + ')', tone: 'neutral' };
  if (dimension === 'delivery' && state === 'provider_accepted') {
    const parsed = text(80).safeParse(provider);
    const name = parsed.success ? parsed.data.trim() : '';
    return {
      tone: result.tone,
      label: name
        ? name + ' accepted submission; receipt and reading unconfirmed'
        : 'Provider accepted submission; provider, receipt and reading unconfirmed',
    };
  }
  return result;
}
