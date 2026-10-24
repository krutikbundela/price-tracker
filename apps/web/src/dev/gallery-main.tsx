import '../validation-policy.js';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '../theme/ThemeProvider.js';
import { ComponentGallery } from './ComponentGallery.js';
import '../theme.css';
const root = document.getElementById('root');
if (!root) throw Error('Missing gallery root');
createRoot(root).render(
  <StrictMode>
    <ThemeProvider>
      <ComponentGallery />
    </ThemeProvider>
  </StrictMode>,
);
