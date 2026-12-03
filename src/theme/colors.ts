/**
 * Design tokens - single source of truth for colors
 * Based on DESIGN.md specification for Server Monitoring Dashboard
 * Light theme: canvas #F3F4F9, cards #FFFFFF, purple primary #7B2CBF, teal secondary #2EC4B6
 */

export const colors = {
  // Canvas & Surfaces
  canvas: '#F3F4F9',
  canvasSecondary: '#ECEEF7',
  surface: '#FFFFFF',
  surfaceHover: '#FAFAFC',
  border: '#E4E7EF',
  borderStrong: '#D1D5E0',

  // Text
  textPrimary: '#1E2022',
  textSecondary: '#8D99AE',
  textMuted: '#A8AEBF',

  // Brand Accents
  primary: '#7B2CBF',
  primarySoft: '#E8D5F9',
  primaryPress: '#5A1CB0',
  secondary: '#2EC4B6',
  secondarySoft: '#D1F4F1',
  secondaryPress: '#249D91',

  // Semantic / Status
  success: '#10B981',
  successSoft: '#E0F7F4',
  successText: '#1A8F82',
  warning: '#F59E0B',
  warningSoft: '#FFF1E0',
  warningText: '#D97706',
  error: '#EF4444',
  errorSoft: '#FFE4E6',
  errorText: '#E11D48',

  // Chart Series (explicit for dataviz consistency)
  chartCpu: '#7B2CBF',
  chartRam: '#2EC4B6',
  chartStorage: '#7B2CBF',
  chartNetwork: '#2EC4B6',
  chartGpu: '#F59E0B',

  // Legacy aliases (for gradual migration - DEPRECATED)
  /** @deprecated Use canvas */
  bg: '#F3F4F9',
  /** @deprecated Use surface */
  card: '#FFFFFF',
  /** @deprecated Use surfaceHover */
  cardAlt: '#FAFAFC',
  /** @deprecated Use border */
  borderActive: '#D1D5E0',
  /** @deprecated Use primary */
  blue: '#7B2CBF',
  /** @deprecated Use primarySoft */
  blueSubtle: '#E8D5F9',
  /** @deprecated Use success */
  green: '#10B981',
  /** @deprecated Use successSoft */
  greenSubtle: '#E0F7F4',
  /** @deprecated Use warning */
  amber: '#F59E0B',
  /** @deprecated Use warningSoft */
  amberSubtle: '#FFF1E0',
  /** @deprecated Use error */
  red: '#EF4444',
  /** @deprecated Use errorSoft */
  redSubtle: '#FFE4E6',
  /** @deprecated Use secondary */
  purple: '#2EC4B6',
  /** @deprecated Use secondarySoft */
  purpleSubtle: '#D1F4F1',
} as const;

export type ColorKey = keyof typeof colors;

// Helper to get color with fallback
export const getColor = (key: ColorKey): string => colors[key];

// Semantic color groups for easy access in components
export const semanticColors = {
  // Status pills - ONLY three semantic states
  online: { bg: colors.successSoft, text: colors.successText, dot: colors.success },
  pending: { bg: colors.warningSoft, text: colors.warningText, dot: colors.warning },
  down: { bg: colors.errorSoft, text: colors.errorText, dot: colors.error },

  // Chart series - use explicit chart-* tokens
  chart: {
    cpu: colors.chartCpu,
    ram: colors.chartRam,
    storage: colors.chartStorage,
    network: colors.chartNetwork,
    gpu: colors.chartGpu,
  },

  // Connection states
  connected: colors.success,
  disconnected: colors.error,
} as const;

// Chart color mapping for SparkLine/DonutChart components (matches DESIGN.md chart-* tokens)
export const chartColors = {
  cpu: colors.chartCpu,      // Primary series (CPU)
  ram: colors.chartRam,      // Secondary series (RAM)
  storage: colors.chartStorage, // Primary alt (Storage)
  network: colors.chartNetwork,  // Secondary alt (Network)
  gpu: colors.chartGpu,     // Warning (GPU/Temp)
} as const;