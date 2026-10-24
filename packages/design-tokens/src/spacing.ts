export const space = {
  '0': 0,
  '0_5': 2,
  '1': 4,
  '2': 8,
  '3': 12,
  '4': 16,
  '5': 20,
  '6': 24,
  '8': 32,
  '10': 40,
  '12': 48,
  '16': 64,
} as const;
export const layout = {
  pageInset: { compact: 16, medium: 24, wide: 32 },
  sectionGap: 24,
  stackGap: 16,
  fieldGap: 16,
  labelGap: 8,
  inlineGap: 8,
  cardPadding: { compact: 16, default: 24 },
  controlPaddingInline: 16,
  controlPaddingBlock: 12,
  contentMax: 1280,
  readingMax: 720,
  authMax: 440,
  sidebarWidth: 240,
  detailMainMin: 480,
  detailAsideMin: 320,
  columnGap: 24,
  dialogMax: 560,
  dialogWideMax: 800,
  chartMinHeight: 240,
} as const;
export const breakpoint = { compact: 0, medium: 640, wide: 1024, expanded: 1440 } as const;
export const size = {
  web: {
    control: { default: 48, compact: 40 },
    target: { minimum: 44 },
    icon: { small: 16, default: 20, large: 24 },
    indicator: 20,
    avatar: 40,
    productImage: 64,
  },
  native: {
    control: { default: 48 },
    target: { minimum: 48 },
    icon: { small: 16, default: 20, large: 24 },
    indicator: 24,
    avatar: 40,
    productImage: 64,
  },
} as const;
export const border = { width: { default: 1, emphasis: 2 } } as const;
export const radius = { none: 0, small: 4, control: 8, card: 12, dialog: 16, pill: 9999 } as const;
export const focus = { width: 3, offset: 2, color: 'color.focus' } as const;
export const layer = {
  base: 0,
  sticky: 10,
  dropdown: 20,
  modal: 30,
  modalPopover: 40,
  toast: 50,
  tooltip: 60,
} as const;
export const motion = {
  duration: { instant: 0, fast: 120, standard: 180, overlay: 220 },
  easing: { standard: 'cubic-bezier(0.2,0,0,1)', linear: 'linear' },
  spinnerPeriod: 1000,
  reducedDuration: 0,
} as const;
export const elevation = {
  web: {
    light: {
      none: 'none',
      low: '0 1px 3px 0 rgba(15,23,42,0.10)',
      medium: '0 4px 12px 0 rgba(15,23,42,0.14)',
      high: '0 12px 32px 0 rgba(15,23,42,0.18)',
    },
    dark: {
      none: 'none',
      low: '0 1px 3px 0 rgba(0,0,0,0.24)',
      medium: '0 4px 12px 0 rgba(0,0,0,0.32)',
      high: '0 12px 32px 0 rgba(0,0,0,0.40)',
    },
  },
  native: {
    none: { offset: { width: 0, height: 0 }, radius: 0, opacity: [0, 0], android: 0 },
    low: { offset: { width: 0, height: 1 }, radius: 2, opacity: [0.1, 0.24], android: 2 },
    medium: { offset: { width: 0, height: 4 }, radius: 6, opacity: [0.14, 0.32], android: 6 },
    high: { offset: { width: 0, height: 12 }, radius: 16, opacity: [0.18, 0.4], android: 12 },
  },
} as const;
export const chart = {
  strokeWidth: 2,
  selectedStrokeWidth: 3,
  markerSize: 6,
  selectedMarkerSize: 8,
  areaFillOpacity: 0,
  baselineDash: '4 4',
} as const;
