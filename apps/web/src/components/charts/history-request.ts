import { Id, Instant } from '@price-tracker/contracts';
import { HISTORY_BUCKET_MS, HISTORY_LIMITS, HISTORY_WEEK_ANCHOR_MS } from './history-model.js';

export type HistoryBucket = 'auto' | '1h' | '6h' | '1d' | '7d';
export interface HistoryDraft {
  startLocal: string;
  endLocal: string;
  associationIds: string[];
  mode: 'raw' | 'aggregated' | '';
  bucket: HistoryBucket | '';
}
export type HistoryReadIntent =
  | { mode: 'raw'; associationIds: string[]; start: string; end: string; limit: 100; cursor: null }
  | {
      mode: 'aggregated';
      associationIds: string[];
      start: string;
      end: string;
      bucket: HistoryBucket;
    };
export type HistoryFormErrors = Partial<
  Record<'start' | 'end' | 'series' | 'mode' | 'bucket', string>
>;
function explicitBucket(value: string): value is keyof typeof HISTORY_BUCKET_MS {
  return Object.hasOwn(HISTORY_BUCKET_MS, value);
}
function knownBucket(value: string): value is HistoryBucket {
  return value === 'auto' || explicitBucket(value);
}

export function parseUtcDraft(value: string): string | null {
  if (value.length > 23) return null;
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(?![\s\S])/.exec(
    value,
  );
  if (!match) return null;
  const parsed = Instant.safeParse(
    match[1] + ':' + (match[2] ?? '00') + '.' + (match[3] ?? '').padEnd(3, '0') + 'Z',
  );
  return parsed.success ? parsed.data : null;
}
export function validateHistoryDraft(
  draft: HistoryDraft,
  availableIds: readonly string[],
  serverAsOf: string,
): { ok: true; request: HistoryReadIntent } | { ok: false; errors: HistoryFormErrors } {
  const errors: HistoryFormErrors = {};
  const start = parseUtcDraft(draft.startLocal),
    end = parseUtcDraft(draft.endLocal);
  const clock = Instant.safeParse(serverAsOf);
  if (!start) errors.start = 'Choose a valid start in UTC.';
  if (!end) errors.end = 'Choose a valid exclusive end in UTC.';
  if (!clock.success)
    errors.end = 'Server reference time is unavailable; no request can be prepared.';
  if (start && end) {
    const span = new Date(end).valueOf() - new Date(start).valueOf();
    if (span <= 0 || span > HISTORY_LIMITS.days * 86400000)
      errors.end = 'End must follow start within at most 366 days.';
    else if (clock.success && end > clock.data)
      errors.end = 'End cannot be later than the server reference time.';
  }
  const available = new Set(availableIds);
  if (
    available.size !== availableIds.length ||
    availableIds.some((id) => !Id.safeParse(id).success) ||
    draft.associationIds.length < 1 ||
    draft.associationIds.length > HISTORY_LIMITS.series ||
    new Set(draft.associationIds).size !== draft.associationIds.length ||
    draft.associationIds.some((id) => !available.has(id))
  )
    errors.series = 'Choose one to eight distinct available history sources.';
  if (draft.mode !== 'raw' && draft.mode !== 'aggregated')
    errors.mode = 'Choose a supported history mode.';
  if (draft.mode === 'aggregated' && !knownBucket(draft.bucket))
    errors.bucket = 'Choose a supported aggregation interval.';
  if (
    start &&
    end &&
    draft.mode === 'aggregated' &&
    explicitBucket(draft.bucket) &&
    !errors.end &&
    !errors.series &&
    !errors.bucket
  ) {
    const size = HISTORY_BUCKET_MS[draft.bucket];
    const anchor = draft.bucket === '7d' ? HISTORY_WEEK_ANCHOR_MS : 0; // Monday 1970-01-05, 00:00 UTC.
    const bins =
      Math.floor((new Date(end).valueOf() - 1 - anchor) / size) -
      Math.floor((new Date(start).valueOf() - anchor) / size) +
      1;
    if (bins * draft.associationIds.length > HISTORY_LIMITS.bins)
      errors.bucket =
        'This interval exceeds 1,000 bins across the selection. Narrow the range or choose a wider interval.';
  }
  if (Object.keys(errors).length || !start || !end) return { ok: false, errors };
  const range = { associationIds: [...draft.associationIds], start, end };
  if (draft.mode === 'raw')
    return { ok: true, request: { ...range, mode: 'raw', limit: 100, cursor: null } };
  if (draft.mode !== 'aggregated' || !knownBucket(draft.bucket))
    return { ok: false, errors: { mode: 'Choose a supported history mode.' } };
  return { ok: true, request: { ...range, mode: 'aggregated', bucket: draft.bucket } };
}
