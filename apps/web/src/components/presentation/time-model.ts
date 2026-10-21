import { Instant } from '@price-tracker/contracts';

export interface PresentedTime {
  instant: string | null;
  absolute: string;
  relative: string | null;
  timeZone: string;
}

// No clock, timers or freshness formula here. The controller supplies a reference snapshot.
export function presentObservationTime(
  value: string | null,
  requestedZone: string,
  referenceAt?: string | null,
): PresentedTime {
  let timeZone = requestedZone;
  let formatter: Intl.DateTimeFormat;
  const create = (zone: string) =>
    new Intl.DateTimeFormat('en-IN', {
      timeZone: zone,
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'short',
    });
  let fallback = false;
  try {
    if (!requestedZone || requestedZone.length > 100) throw Error('Invalid time zone');
    formatter = create(requestedZone);
  } catch {
    timeZone = 'UTC';
    fallback = true;
    formatter = create('UTC');
  }
  const parsed = Instant.safeParse(value);
  if (!parsed.success) return { instant: null, absolute: 'Time unknown', relative: null, timeZone };
  const observed = new Date(parsed.data);
  let relative: string | null = null;
  if (referenceAt !== undefined) {
    const reference = Instant.safeParse(referenceAt);
    if (!reference.success) relative = 'Age unavailable: reference time unknown';
    else {
      const seconds = Math.floor((new Date(reference.data).valueOf() - observed.valueOf()) / 1000);
      if (seconds < 0) relative = 'Observation is ahead of the reference clock';
      else if (seconds < 60) relative = 'Less than a minute before reference time';
      else {
        const [count, unit]: [number, string] =
          seconds < 3600
            ? [Math.floor(seconds / 60), 'minute']
            : seconds < 86400
              ? [Math.floor(seconds / 3600), 'hour']
              : [Math.floor(seconds / 86400), 'day'];
        relative = count + ' ' + unit + (count === 1 ? '' : 's') + ' before reference time';
      }
    }
  }
  return {
    instant: parsed.data,
    absolute:
      formatter.format(observed) +
      ' (' +
      timeZone +
      (fallback ? '; requested time zone unavailable' : '') +
      ')',
    relative,
    timeZone,
  };
}
