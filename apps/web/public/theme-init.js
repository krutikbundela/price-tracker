/* Blocking, self-hosted first-paint initializer. Enum only; no network or private data. */
(function () {
  let mode = 'system';
  try {
    const stored = window.localStorage.getItem('pt.web.theme.v1');
    if (stored === 'light' || stored === 'dark') mode = stored;
  } catch {
    /* Storage is optional. */
  }
  let dark = false;
  try {
    dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    /* Light fallback. */
  }
  document.documentElement.setAttribute(
    'data-theme',
    mode === 'system' ? (dark ? 'dark' : 'light') : mode,
  );
})();
