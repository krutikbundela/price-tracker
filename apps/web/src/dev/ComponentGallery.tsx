import { useState } from 'react';
import { ThemePreference } from '../theme/ThemeProvider.js';
import { galleryProvenance, syntheticDescription } from './fixtures.js';
import { ActionGallery } from './ActionGallery.js';
import { ActionButton } from '../components/ui/ActionButton.js';
export function ComponentGallery() {
  const [intents, setIntents] = useState(0);
  return (
    <main data-gallery={galleryProvenance}>
      <h1>Synthetic component gallery</h1>
      <p>This isolated development gallery contains synthetic inputs and inert local callbacks.</p>
      <p>
        No account, retailer collection, notification, or saved preference request is performed.
      </p>
      <ThemePreference />
      <section aria-labelledby="synthetic-heading">
        <h2 id="synthetic-heading">Presentation inputs</h2>
        <p>{syntheticDescription}</p>
        <ActionButton label="Record local intent" onActivate={() => setIntents((n) => n + 1)} />
        <p role="status" aria-label="Local intent count">
          Local intents: {intents}
        </p>
      </section>
      <ActionGallery />
    </main>
  );
}
