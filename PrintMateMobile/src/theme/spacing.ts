/**
 * PrintMate Mobile - Spacing, Corner Radius, and Typography Tokens
 * Consistent 4px-based precision grid architecture.
 */

export const SPACING = {
  micro: 4,
  compact: 8,
  component: 12,
  standard: 16,
  section: 20,
  major: 24,
  large: 32,
} as const;

export const RADIUS = {
  xs: 4,
  sm: 8,
  md: 10,
  lg: 12,
  xl: 14,
  container: 16,
  full: 9999,
} as const;

export const TYPOGRAPHY = {
  screenTitle: {
    fontSize: 26,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '500' as const,
  },
  label: {
    fontSize: 12,
    fontWeight: '500' as const,
    letterSpacing: 0.2,
  },
  labelMuted: {
    fontSize: 11,
    fontWeight: '500' as const,
    letterSpacing: 0.3,
  },
  tabularValue: {
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
    fontWeight: '600' as const,
  },
} as const;

