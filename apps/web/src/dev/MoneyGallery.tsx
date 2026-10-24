import { useState } from 'react';
import { parseInrDraft, formatInrMinor, type InrDraftResult } from '@price-tracker/contracts';
import { Surface } from '../components/layout/Surface.js';
import { ActionButton } from '../components/ui/ActionButton.js';
import { MoneyInput } from '../components/ui/MoneyInput.js';

const messages = {
  format: 'Use decimal digits or Indian grouping.',
  precision: 'Use at most two decimal places; no rounding is applied.',
  range: 'Amount exceeds the contract bound.',
};
export function MoneyGallery() {
  const [raw, setRaw] = useState('');
  const [result, setResult] = useState<InrDraftResult | null>(null);
  const error =
    result?.kind === 'invalid'
      ? messages[result.reason]
      : result?.kind === 'incomplete'
        ? 'Complete the amount before committing.'
        : undefined;
  return (
    <Surface title="Synthetic exact money input">
      <MoneyInput
        label="Synthetic amount"
        rawText={raw}
        currency="INR"
        onRawTextChange={(value) => {
          setRaw(value);
          setResult(null);
        }}
        {...(error ? { error } : {})}
        description="Local input only. Optional ₹, decimal digits or strict Indian grouping; at most two decimal places."
      />
      <ActionButton label="Commit local amount" onActivate={() => setResult(parseInrDraft(raw))} />
      <p aria-label="Money result">
        {result?.kind === 'valid'
          ? 'Validated minor units: ' +
            result.minor +
            '; exact display: ' +
            formatInrMinor(result.minor)
          : result?.kind === 'blank'
            ? 'Blank draft; no amount.'
            : 'No validated amount.'}
      </p>
      <p>
        Generic zero is valid. Target-price positivity is enforced by its owning feature. Unknown
        fees are never passed as zero.
      </p>
    </Surface>
  );
}
