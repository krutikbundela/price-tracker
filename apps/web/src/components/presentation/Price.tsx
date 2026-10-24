import { formatInrMinor } from '@price-tracker/contracts';
import { DomainStatusBadge, ObservationTime, ObservationTimes } from './Status.js';
import {
  basisLabels,
  formatSupportDuration,
  parseBuyingSignal,
  parsePriceEvidence,
  parsePricePresentation,
  priceReasonLabels,
} from './price-model.js';

export function PriceDisplay({ view, timeZone }: { view: unknown; timeZone: string }) {
  const price = parsePricePresentation(view);
  if (price.state === 'unavailable') return <p>{priceReasonLabels[price.reason]}</p>;
  return (
    <div className="pt-stack pt-price-display">
      <p>
        {price.state === 'current'
          ? 'Current public observed price'
          : 'Last known amount — not current'}
      </p>
      <strong className="pt-price-amount">{formatInrMinor(price.amountMinor)}</strong>
      <p>{basisLabels[price.basis]}</p>
      {price.basis === 'unconditional_listed' && (
        <p>
          {price.evidence.mandatoryFeeState === 'unknown'
            ? 'Mandatory fees unknown; the listed amount is not a checkout total.'
            : 'Listed amount excludes separately reported mandatory fees; see the evidence.'}
        </p>
      )}
      <p>
        Source: {price.evidence.source}. Variant: {price.evidence.variant}.
      </p>
      {price.reason && <p>{priceReasonLabels[price.reason]}</p>}
      <ObservationTime label="Observed" value={price.evidence.observedAt} timeZone={timeZone} />
      <ObservationTime label="Price status as of" value={price.asOf} timeZone={timeZone} />
      <p>Public INR observation for India; not a guaranteed personal checkout price.</p>
    </div>
  );
}

export function PriceEvidence({ evidence, timeZone }: { evidence: unknown; timeZone: string }) {
  const value = parsePriceEvidence(evidence);
  if (!value || !value.displayPermitted || value.quality === 'invalidated')
    return <p>Price evidence unavailable.</p>;
  return (
    <div className="pt-stack">
      <p>
        Source evidence: {value.source}. Intended variant: {value.variant}.
      </p>
      <p>Market: India. Currency: INR. Public pricing context.</p>
      <div className="pt-inline">
        <DomainStatusBadge dimension="freshness" state={value.freshness} />
        <DomainStatusBadge dimension="availability" state={value.availability} />
        <DomainStatusBadge dimension="quality" state={value.quality} />
      </div>
      <ObservationTimes
        lastPricedAt={value.observedAt}
        latestAttemptAt={value.latestAttempt.finishedAt}
        latestAttemptOutcome={value.latestAttempt.outcome}
        timeZone={timeZone}
      />
      <ObservationTime
        label="Availability observed"
        value={value.availabilityObservedAt}
        timeZone={timeZone}
      />
      <ObservationTime
        label={'Source time (' + value.sourceTimeSemantics + ')'}
        value={value.sourceQuoteAt}
        timeZone={timeZone}
      />
      <ObservationTime
        label="Freshness expires"
        value={value.freshnessExpiresAt}
        timeZone={timeZone}
      />
      <p>
        {value.mandatoryFeeState === 'unknown'
          ? 'Mandatory fees unknown; no zero or checkout total assumed.'
          : value.mandatoryFeeState === 'not_applicable'
            ? 'Mandatory fees reported not applicable; no total inferred.'
            : 'Mandatory fees reported complete for this observation.'}
      </p>
      <p>
        Known mandatory total:{' '}
        {value.mandatoryTotalMinor === null
          ? 'Unknown / not established'
          : formatInrMinor(value.mandatoryTotalMinor)}
      </p>
      <p>
        Reference MRP: {value.mrpMinor === null ? 'Not provided' : formatInrMinor(value.mrpMinor)}.
        Reference only; not a historical baseline or savings claim.
      </p>
      {value.fees.length > 0 && (
        <ul aria-label="Observed fee components">
          {value.fees.map((fee, index) => (
            <li key={index}>
              {fee.label} ({fee.kind}):{' '}
              {fee.state === 'known' && fee.amountMinor !== null
                ? formatInrMinor(fee.amountMinor)
                : fee.state === 'unknown'
                  ? 'Unknown'
                  : 'Not applicable'}
            </li>
          ))}
        </ul>
      )}
      {value.conditions.length > 0 && (
        <ul aria-label="Public observation conditions">
          {value.conditions.map((condition, index) => (
            <li key={index}>{condition}</li>
          ))}
        </ul>
      )}
      {value.offers.length > 0 && (
        <ul aria-label="Conditional offers excluded from unconditional price">
          {value.offers.map((offer, index) => (
            <li key={index} className="pt-stack">
              <p>
                {offer.label} ({offer.kind}):{' '}
                {offer.amountMinor === null ? 'Amount unknown' : formatInrMinor(offer.amountMinor)}.
                Eligibility: {offer.eligibility}.
              </p>
              <p>Condition: {offer.condition}</p>
              <p>
                Stacking information: {offer.stackingKnown ? 'known' : 'unknown'}; not automatically
                applied.
              </p>
              <ObservationTime label="Offer expiry" value={offer.expiresAt} timeZone={timeZone} />
            </li>
          ))}
        </ul>
      )}
      <p>
        Conditional amounts are separate information, not an unconditional price or eligibility
        promise.
      </p>
    </div>
  );
}

const signalLabels = {
  below_usual: 'At least 10% below this listing’s recorded baseline',
  not_below_usual: 'No qualifying below-baseline signal',
  insufficient_history: 'Insufficient history for a recorded baseline',
  no_current_price: 'No comparable current price for a signal',
  unavailable: 'Buying signal unavailable',
} as const;

export function BuyingSignalPanel({ view, timeZone }: { view: unknown; timeZone: string }) {
  const signal = parseBuyingSignal(view);
  if (!signal)
    return (
      <p>Buying signal unavailable: evidence is missing, inconsistent or no longer permitted.</p>
    );
  return (
    <div className="pt-stack">
      <h3>{signalLabels[signal.status]}</h3>
      <ObservationTime label="Signal assessed as of" value={signal.asOf} timeZone={timeZone} />
      <p>
        Listing: {signal.source}. Variant: {signal.variant}. {basisLabels[signal.basis]} (INR).
      </p>
      <p>
        Current amount in this assessment:{' '}
        {signal.currentMinor === null ? 'Unavailable' : formatInrMinor(signal.currentMinor)}
      </p>
      <p>
        Recorded baseline:{' '}
        {signal.baselineReady && signal.baselineMinor !== null
          ? formatInrMinor(signal.baselineMinor)
          : 'Not ready; no measured baseline shown'}
      </p>
      <p>Historical baseline: {signal.baselineReady ? 'ready' : 'not ready'}. Threshold: 10%.</p>
      <ObservationTime label="Signal observation" value={signal.observedAt} timeZone={timeZone} />
      <ObservationTime
        label="Signal freshness expires"
        value={signal.freshnessExpiresAt}
        timeZone={timeZone}
      />
      {signal.coverage ? (
        <div className="pt-stack">
          <ObservationTime
            label="Requested baseline start"
            value={signal.coverage.requestedStart}
            timeZone={timeZone}
          />
          <ObservationTime
            label="Requested baseline end"
            value={signal.coverage.requestedEnd}
            timeZone={timeZone}
          />
          <ObservationTime
            label="Effective baseline start"
            value={signal.coverage.effectiveStart}
            timeZone={timeZone}
          />
          <ObservationTime
            label="Effective baseline end"
            value={signal.coverage.effectiveEnd}
            timeZone={timeZone}
          />
          <p>
            Recorded support: {formatSupportDuration(signal.coverage.coveredMs)} of{' '}
            {formatSupportDuration(signal.coverage.effectiveMs)} in the effective window. Requested
            span: {formatSupportDuration(signal.coverage.requestedMs)}.
          </p>
          <p>
            Recent support: {formatSupportDuration(signal.coverage.recentCoveredMs)} of{' '}
            {formatSupportDuration(signal.coverage.recentSpanMs)}. Qualifying days:{' '}
            {signal.coverage.qualifyingDays}.
          </p>
        </div>
      ) : (
        <p>Coverage evidence unavailable.</p>
      )}
      <details>
        <summary>Calculation evidence</summary>
        <div className="pt-stack">
          <p>
            Statistic: lower time-weighted median. Formula version: {signal.formulaVersion}.
            Threshold: 1000 basis points.
          </p>
          {signal.coverage && (
            <>
              <p>
                Exact recorded support: {signal.coverage.coveredMs} ms. Effective window:{' '}
                {signal.coverage.effectiveMs} ms. Requested window: {signal.coverage.requestedMs}{' '}
                ms.
              </p>
              <p>
                Exact recent support: {signal.coverage.recentCoveredMs} ms of{' '}
                {signal.coverage.recentSpanMs} ms.
              </p>
            </>
          )}
        </div>
      </details>
      {signal.limitations.length > 0 && (
        <ul aria-label="Buying signal limitations">
          {signal.limitations.map((limitation, index) => (
            <li key={index}>{limitation}</li>
          ))}
        </ul>
      )}
      <p>
        This assessment describes recorded observations. It is not a price prediction or guaranteed
        best time to buy. Listed-price signals exclude fees.
      </p>
    </div>
  );
}
