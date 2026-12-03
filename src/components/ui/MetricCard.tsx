import { View, Text, StyleSheet } from 'react-native';
import { SparkLine } from '../charts/SparkLine';
import { colors, chartColors, typography, spacing, rounded, elevation, components } from '@/theme';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subInfo?: string;
  badge?: React.ReactNode;
  trend?: number[];
  trendColor?: keyof typeof chartColors;
  style?: object;
}

/**
 * Metric card - displays a single metric with optional sparkline
 * Uses cardDefault from design tokens, numeric tokens with tabular-nums
 */
export function MetricCard({
  label,
  value,
  unit,
  subInfo,
  badge,
  trend,
  trendColor = 'cpu',
  style,
}: MetricCardProps) {
  return (
    <View style={[components.cardDefault, style]}>
      <View style={styles.header}>
        <Text style={[typography.cardTitle, { color: colors.textMuted }]}>{label}</Text>
        {badge}
      </View>
      <View style={styles.valueRow}>
        <Text style={[typography.numericMd, { color: colors.textPrimary }]}>
          {value}
          {unit && <Text style={[typography.bodySm, { color: colors.textMuted }]}>{unit}</Text>}
        </Text>
        {subInfo && <Text style={[typography.bodySm, { color: colors.textSecondary }]}>{subInfo}</Text>}
      </View>
      {trend && trend.length >= 2 && (
        <View style={styles.sparkline}>
          <SparkLine data={trend} color={trendColor} height={42} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  sparkline: {
    marginTop: spacing.xs,
  },
});