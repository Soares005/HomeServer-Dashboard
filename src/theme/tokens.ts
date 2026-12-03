/**
 * Design tokens - single source of truth for all design values
 * Based on DESIGN.md specification for Server Monitoring Dashboard
 */

import { colors } from './colors';
import type { TextStyle } from 'react-native';

// ============================================================================
// Typography Tokens
// ============================================================================

export const typography = {
  // Display / Headlines
  displayXl: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  displayLg: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 24,
    fontWeight: '700' as const,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  displayMd: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  displaySm: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 18,
    fontWeight: '600' as const,
    lineHeight: 24,
    letterSpacing: -0.1,
  },

  // Card / Section Titles
  cardTitle: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
    letterSpacing: 0.2,
  },
  cardSubtitle: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 12,
    fontWeight: '500' as const,
    lineHeight: 16,
    letterSpacing: 0.3,
    textTransform: 'uppercase' as const,
  },

  // Body / UI Text
  bodyLg: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
    letterSpacing: 0,
  },
  bodySm: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
    letterSpacing: 0,
  },
  caption: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 11,
    fontWeight: '500' as const,
    lineHeight: 14,
    letterSpacing: 0.4,
    textTransform: 'uppercase' as const,
  },

  // Numeric / Tabular (MANDATORY: fontVariant: ['tabular-nums'])
  numericXl: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 36,
    fontWeight: '700' as const,
    lineHeight: 42,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
  numericLg: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 28,
    fontWeight: '700' as const,
    lineHeight: 34,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
  numericMd: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 26,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
  numericSm: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 18,
    letterSpacing: 0,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
  numericXs: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 12,
    fontWeight: '600' as const,
    lineHeight: 16,
    letterSpacing: 0,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },

  // Buttons
  buttonMd: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
    letterSpacing: 0,
  },
  buttonSm: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 12,
    fontWeight: '600' as const,
    lineHeight: 16,
    letterSpacing: 0,
  },

  // Monospace (code, IDs, logs)
  monoSm: {
    fontFamily: 'JetBrains Mono, ui-monospace, SF Mono, Menlo, monospace',
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 18,
    letterSpacing: 0,
  },
  monoXs: {
    fontFamily: 'JetBrains Mono, ui-monospace, SF Mono, Menlo, monospace',
    fontSize: 10,
    fontWeight: '400' as const,
    lineHeight: 14,
    letterSpacing: 0,
  },
};

// ============================================================================
// Spacing Tokens
// ============================================================================

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  section: 48,
} as const;

// ============================================================================
// Border Radius Tokens
// ============================================================================

export const rounded = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 20,
  pill: 9999,
} as const;

// ============================================================================
// Elevation / Shadow Tokens
// ============================================================================

export const elevation = {
  level0: {
    shadowColor: colors.canvas,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  level1: {
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  level2: {
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  level3: {
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 5,
  },
} as const;

// ============================================================================
// Component Tokens (composed from primitives)
// ============================================================================

export const components = {
  // Cards
  cardDefault: {
    backgroundColor: colors.surface,
    borderRadius: rounded.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.level1,
  },
  cardCompact: {
    backgroundColor: colors.surface,
    borderRadius: rounded.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.level0,
  },
  cardElevated: {
    backgroundColor: colors.surface,
    borderRadius: rounded.xxl,
    padding: spacing.xl,
    borderWidth: 0,
    ...elevation.level3,
  },

  // Pills / Badges (status) - three semantic states only
  pillOnline: {
    backgroundColor: colors.successSoft,
    borderRadius: rounded.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  pillOnlineText: {
    color: colors.successText,
    ...typography.caption,
  },
  pillPending: {
    backgroundColor: colors.warningSoft,
    borderRadius: rounded.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  pillPendingText: {
    color: colors.warningText,
    ...typography.caption,
  },
  pillDown: {
    backgroundColor: colors.errorSoft,
    borderRadius: rounded.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  pillDownText: {
    color: colors.errorText,
    ...typography.caption,
  },

  // Connection Pill
  connectionPill: {
    backgroundColor: colors.canvasSecondary,
    borderRadius: rounded.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  connectionDotOnline: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.success,
    marginRight: spacing.xs,
  },
  connectionDotOffline: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.error,
    marginRight: spacing.xs,
  },
  connectionText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '500' as const,
  },

  // Buttons
  buttonPrimary: {
    backgroundColor: colors.primary,
    borderRadius: rounded.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  buttonPrimaryText: {
    color: '#FFFFFF',
    ...typography.buttonMd,
  },
  buttonSecondary: {
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  buttonSecondaryText: {
    color: colors.textPrimary,
    ...typography.buttonMd,
  },

  // Inputs
  textInput: {
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    ...typography.bodyMd,
  },
  textInputFocused: {
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.primary,
    color: colors.textPrimary,
    ...typography.bodyMd,
  },

  // Charts
  sparkline: {
    height: 42,
  },
  donut: {
    size: 110,
    strokeWidth: 10,
  },

  // Tabs
  tabBar: {
    backgroundColor: colors.canvasSecondary,
    borderRadius: rounded.md,
    padding: spacing.xxs,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row' as const,
    gap: spacing.xxs,
  },
  tabItem: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: rounded.sm,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  tabItemActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
  },
  tabText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500' as const,
  },
  tabTextActive: {
    color: colors.textPrimary,
    fontWeight: '600' as const,
  },

  // Toast
  toast: {
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.level3,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    maxWidth: 500,
  },
} as const;

// ============================================================================
// Layout Constants
// ============================================================================

export const layout = {
  maxContentWidth: 1200,
  cardGridGap: spacing.lg,
  sectionGap: spacing.section,
  cardInternalPadding: spacing.lg,
  cardCompactPadding: spacing.md,
  cardElevatedPadding: spacing.xl,
} as const;

// ============================================================================
// Type Exports
// ============================================================================

export type TypographyToken = keyof typeof typography;
export type SpacingToken = keyof typeof spacing;
export type RoundedToken = keyof typeof rounded;
export type ElevationToken = keyof typeof elevation;
export type ComponentToken = keyof typeof components;