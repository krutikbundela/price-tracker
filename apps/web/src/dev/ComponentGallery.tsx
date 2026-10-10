import { useState } from 'react';
import { ThemePreference } from '../theme/ThemeProvider.js';
import { galleryProvenance, syntheticDescription } from './fixtures.js';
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
        <button type="button" onClick={() => setIntents((n) => n + 1)}>
          Record local intent
        </button>
        <p role="status">Local intents: {intents}</p>
      </section>
    </main>
  );
}
