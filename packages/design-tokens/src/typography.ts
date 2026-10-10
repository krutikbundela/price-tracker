export const fonts = {
  sans: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  code: 'ui-monospace, SFMono-Regular, Consolas, monospace',
  weight: { regular: 400, medium: 500, semibold: 600, bold: 700 },
} as const;
export const typography = {
  caption: { size: 12, lineHeight: 18, ratio: 1.5, weight: 400, letterSpacing: 0 },
  meta: { size: 14, lineHeight: 21, ratio: 1.5, weight: 400, letterSpacing: 0 },
  label: { size: 14, lineHeight: 21, ratio: 1.5, weight: 600, letterSpacing: 0 },
  body: { size: 16, lineHeight: 24, ratio: 1.5, weight: 400, letterSpacing: 0 },
  bodyStrong: { size: 16, lineHeight: 24, ratio: 1.5, weight: 600, letterSpacing: 0 },
  section: { size: 20, lineHeight: 28, ratio: 1.4, weight: 600, letterSpacing: 0 },
  page: { size: 28, lineHeight: 35, ratio: 1.25, weight: 700, letterSpacing: 0 },
  price: { size: 24, lineHeight: 30, ratio: 1.25, weight: 700, letterSpacing: 0 },
  priceLarge: { size: 32, lineHeight: 40, ratio: 1.25, weight: 700, letterSpacing: 0 },
} as const;
