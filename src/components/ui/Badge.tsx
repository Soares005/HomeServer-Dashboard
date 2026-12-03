import { View, Text, StyleSheet } from 'react-native';
import { semanticColors, typography, rounded, spacing, colors } from '@/theme';

type StatusVariant = 'online' | 'pending' | 'down';

interface BadgeProps {
  variant: StatusVariant;
  label: string;
  size?: 'sm' | 'md';
}

/**
 * Semantic status badge - ONLY three variants per DESIGN.md
 * Uses pill radius, caption typography, semantic colors only
 */
export function Badge({ variant, label, size = 'md' }: BadgeProps) {
  const config = semanticColors[variant];
  const paddingH = size === 'sm' ? spacing.xs : spacing.md;
  const paddingV = size === 'sm' ? spacing.xxs : spacing.xs;

  return (
    <View style={[styles.badge, { backgroundColor: config.bg, paddingHorizontal: paddingH, paddingVertical: paddingV }]}>
      <Text style={[styles.badgeText, { color: config.text }, typography.caption]}>{label}</Text>
    </View>
  );
}

/**
 * Legacy badge for backward compatibility - deprecated
 * @deprecated Use Badge with variant prop instead
 */
interface LegacyBadgeProps {
  label: string;
  color: string;
  bg: string;
  size?: 'sm' | 'md';
}

export function LegacyBadge({ label, color, bg, size = 'md' }: LegacyBadgeProps) {
  const paddingH = size === 'sm' ? 6 : 8;
  const paddingV = size === 'sm' ? 2 : 3;
  const fontSize = size === 'sm' ? 9 : 10;
  const dotSize = size === 'sm' ? 4 : 5;

  return (
    <View style={[styles.legacyBadge, { backgroundColor: bg, borderColor: color }, { paddingHorizontal: paddingH, paddingVertical: paddingV }]}>
      <View style={[styles.legacyBadgeDot, { backgroundColor: color }, { width: dotSize, height: dotSize }]} />
      <Text style={[styles.legacyBadgeText, { color, fontSize }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rounded.pill,
  },
  badgeText: {
    fontWeight: '500',
    letterSpacing: 0.4,
  },
  legacyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
  },
  legacyBadgeDot: {
    borderRadius: 2,
    marginRight: 5,
  },
  legacyBadgeText: {
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});