import { useState } from 'react';
import { ThemePreference } from '../theme/ThemeProvider.js';
import { galleryProvenance, syntheticDescription } from './fixtures.js';
import { ActionGallery } from './ActionGallery.js';
import { ActionButton } from '../components/ui/ActionButton.js';
import { ScreenFrame } from '../components/layout/ScreenFrame.js';
import { Surface } from '../components/layout/Surface.js';
import { FeedbackGallery } from './FeedbackGallery.js';
import { FieldsGallery } from './FieldsGallery.js';
import { MoneyGallery } from './MoneyGallery.js';
import { DialogsGallery } from './DialogsGallery.js';
import { NavigationGallery } from './NavigationGallery.js';
import { ScopeGallery } from './ScopeGallery.js';
import { StatusGallery } from './StatusGallery.js';
import { PriceGallery } from './PriceGallery.js';
import { HistoryGallery } from './HistoryGallery.js';
import { ChartGallery } from './ChartGallery.js';
export function ComponentGallery() {
  const [intents, setIntents] = useState(0);
  return (
    <ScreenFrame
      title="Synthetic component gallery"
      description="This isolated development gallery contains synthetic inputs and inert local callbacks."
    >
      <div data-gallery={galleryProvenance} />
      <p>
        No account, retailer collection, notification, or saved preference request is performed.
      </p>
      <ThemePreference />
      <Surface title="Presentation inputs">
        <p>{syntheticDescription}</p>
        <ActionButton label="Record local intent" onActivate={() => setIntents((n) => n + 1)} />
        <p role="status" aria-label="Local intent count">
          Local intents: {intents}
        </p>
      </Surface>
      <ActionGallery />
      <FeedbackGallery />
      <FieldsGallery />
      <MoneyGallery />
      <DialogsGallery />
      <NavigationGallery />
      <ScopeGallery />
      <StatusGallery />
      <PriceGallery />
      <HistoryGallery />
      <ChartGallery />
    </ScreenFrame>
  );
}
