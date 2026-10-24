import { useState } from 'react';
import { Surface } from '../components/layout/Surface.js';
import { SelectField } from '../components/ui/Fields.js';
import {
  BuyingSignalPanel,
  PriceDisplay,
  PriceEvidence,
} from '../components/presentation/Price.js';
import { parsePricePresentation } from '../components/presentation/price-model.js';
import { syntheticPriceScenario, syntheticSignalScenario } from './price-fixtures.js';

const priceOptions = [
  ['current', 'Current listed price with unknown fees'],
  ['known_zero_fee', 'Known zero delivery fee'],
  ['known_total', 'Known mandatory total'],
  ['zero', 'Generic exact zero display'],
  ['maximum', 'Exact maximum amount'],
  ['stale', 'Stale observation'],
  ['held', 'Held amount'],
  ['failed', 'Older price with later failed check'],
  ['stock', 'Older price with later stock fact'],
  ['unknown_age', 'Unknown freshness authority'],
  ['no_observation', 'No observation'],
  ['unsupported', 'Unsupported source'],
  ['revoked', 'Revoked display permission'],
  ['expired_current', 'Contradictory current at expiry'],
].map(([id, label]) => ({ id: id ?? '', label: label ?? '' }));
const signalOptions = [
  ['below_usual', 'Backend below-baseline result'],
  ['not_below_usual', 'Backend nonqualifying result'],
  ['insufficient_history', 'Insufficient history'],
  ['no_current_price', 'No current price'],
  ['unavailable', 'Unavailable signal'],
  ['revoked', 'Revoked signal permission'],
  ['contradictory', 'Contradictory readiness'],
].map(([id, label]) => ({ id: id ?? '', label: label ?? '' }));

export function PriceGallery() {
  const [priceScenario, setPriceScenario] = useState('current');
  const [signalScenario, setSignalScenario] = useState('below_usual');
  const price = syntheticPriceScenario(priceScenario);
  const validated = parsePricePresentation(price);
  return (
    <>
      <Surface title="Synthetic price and evidence">
        <p>
          Frozen synthetic backend response dated January 2026; these are not acquired retailer
          prices.
        </p>
        <SelectField
          label="Synthetic price scenario"
          value={priceScenario}
          onValueChange={setPriceScenario}
          options={priceOptions}
        />
        <PriceDisplay view={price} timeZone="Asia/Kolkata" />
        {validated.state !== 'unavailable' && (
          <PriceEvidence evidence={validated.evidence} timeZone="Asia/Kolkata" />
        )}
      </Surface>
      <Surface title="Synthetic buying signal">
        <p>
          Hand-authored backend presentation fixture; the browser computes no baseline, rank or
          buying decision.
        </p>
        <SelectField
          label="Synthetic signal scenario"
          value={signalScenario}
          onValueChange={setSignalScenario}
          options={signalOptions}
        />
        <BuyingSignalPanel view={syntheticSignalScenario(signalScenario)} timeZone="Asia/Kolkata" />
      </Surface>
    </>
  );
}
