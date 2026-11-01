import { useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { z } from 'zod';
import { createBrowserAuthRuntime, coordinationKey } from '../src/features/auth/browser-runtime.js';
import { PrivateAuthBoundary } from '../src/features/auth/PrivateAuthBoundary.js';
import { createBrowserLogoutController } from '../src/features/auth/logout.js';
import { createWebAuthTransport } from '../src/features/auth/transport.js';
import './auth-harness.css';
// SYNTHETIC_AUTH_COORDINATOR_HARNESS: built only by its explicit test configuration.
let logout: ReturnType<typeof createBrowserLogoutController> | null = null;
const runtime = createBrowserAuthRuntime({
  target: window,
  pendingLogout: () => logout?.pending() ?? true,
  maskPrivate: () => {
    document.documentElement.dataset.privateHidden = 'true';
  },
});
logout = createBrowserLogoutController({
  local: () => window.localStorage,
  session: () => window.sessionStorage,
  randomId: () => crypto.randomUUID(),
  port: createWebAuthTransport(window.fetch.bind(window)),
  coordinator: runtime.coordinator,
});
runtime.coordinator.subscribe(() => {
  if (runtime.coordinator.getSnapshot().mode === 'active')
    delete document.documentElement.dataset.privateHidden;
});
const decoder = z.strictObject({ value: z.string() });
async function control(action: string) {
  await fetch('/__synthetic/control', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
}
function Private() {
  const [draft, setDraft] = useState(''),
    [result, setResult] = useState('none');
  return (
    <section data-private-content>
      <label>
        Synthetic private draft
        <input
          aria-label="Synthetic private draft"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      </label>
      <button
        onClick={() => {
          void runtime.coordinator
            .request({ method: 'GET', path: '/me', decoder })
            .then((outcome) =>
              setResult(outcome.kind === 'success' ? outcome.data.value : outcome.kind),
            );
        }}
      >
        Read synthetic private data
      </button>
      <p aria-label="Synthetic private result">{result}</p>
    </section>
  );
}
function App() {
  const state = useSyncExternalStore(
    runtime.coordinator.subscribe,
    runtime.coordinator.getSnapshot,
    runtime.coordinator.getSnapshot,
  );
  return (
    <main>
      <h1>Synthetic auth coordinator test harness</h1>
      <p>
        Inert synthetic protocol tests only. No real accounts, provider or product observations.
      </p>
      <p aria-label="Auth state" data-owner={state.ownerId ?? ''}>
        {state.mode}
      </p>
      <button
        onClick={() => {
          void runtime.coordinator.demand();
        }}
      >
        Demand synthetic session
      </button>
      <button
        onClick={() => {
          void runtime.coordinator.retry();
        }}
      >
        Recheck synthetic session
      </button>
      <button
        onClick={() => {
          void logout?.logout();
        }}
      >
        Sign out synthetic session
      </button>
      <button
        onClick={() => {
          void logout?.retry();
        }}
      >
        Retry synthetic logout
      </button>
      <button
        onClick={() => {
          void runtime.coordinator.continueAfterAccountChange();
        }}
      >
        Continue with verified synthetic owner
      </button>
      <button
        onClick={() => {
          void control('owner-b').then(() => {
            const event = { version: 1, type: 'invalidate', eventId: crypto.randomUUID() };
            runtime.coordinator.receive(event);
            localStorage.setItem(coordinationKey, JSON.stringify(event));
          });
        }}
      >
        Switch synthetic owner
      </button>
      <PrivateAuthBoundary
        coordinator={runtime.coordinator}
        fallback={<p>No verified private presentation.</p>}
      >
        <Private />
      </PrivateAuthBoundary>
      <a href="/auth-public.html">Public test navigation</a>
    </main>
  );
}
const root = document.getElementById('root');
if (!root) throw Error('Missing test root');
createRoot(root).render(<App />);
void runtime.start();
