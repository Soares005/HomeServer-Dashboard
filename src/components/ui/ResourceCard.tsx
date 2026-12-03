import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SparkLine } from '../charts/SparkLine';
import { Badge } from './Badge';
import { colors, typography, spacing, rounded, components, semanticColors, chartColors } from '@/theme';

interface ResourceCardProps {
  name: string;
  detail: string;
  percent: number;
  trend?: number[];
  trendColor?: keyof typeof chartColors;
  tempC?: number | null;
  thermalBadge?: string;
  onTempPress?: () => void;
  showProgress?: boolean;
  progressColor?: keyof typeof colors;
  freeText?: string;
  dockerText?: string;
  style?: object;
}

/**
 * Resource card - displays system resource (CPU, RAM, Storage, Network) with progress bar
 * Uses cardDefault, numeric tokens with tabular-nums, semantic status pills
 */
export function ResourceCard({
  name,
  detail,
  percent,
  trend,
  trendColor = 'cpu',
  tempC,
  thermalBadge,
  onTempPress,
  showProgress,
  progressColor,
  freeText,
  dockerText,
  style,
}: ResourceCardProps) {
  const trendColorKey = trendColor as keyof typeof chartColors;
  const progressColorValue = progressColor ? colors[progressColor] : colors.success;

  return (
    <View style={[components.cardDefault, style]}>
      <View style={styles.header}>
        <View>
          <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>{name}</Text>
          <Text style={[typography.bodySm, { color: colors.textMuted }]}>{detail}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[typography.numericSm, { color: colors.textPrimary }]}>{percent}%</Text>
          {tempC != null && thermalBadge && onTempPress && (
            <TouchableOpacity
              style={styles.tempBadge}
              onPress={onTempPress}
              activeOpacity={0.7}
            >
              <View style={styles.tempDot} />
              <Text style={styles.tempBadgeText}>
                {tempC}°C · {thermalBadge}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      {trend && trend.length >= 2 && (
        <View style={styles.sparkline}>
          <SparkLine data={trend} color={trendColorKey} height={42} />
        </View>
      )}
      {showProgress && (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(100, Math.max(0, percent))}%`,
                backgroundColor: progressColorValue,
              },
            ]}
          />
        </View>
      )}
      {(freeText || dockerText) && (
        <View style={styles.detailRow}>
          {freeText && <Text style={styles.freeText}>{freeText}</Text>}
          {dockerText && <Text style={styles.dockerText}>{dockerText}</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  sparkline: {
    marginTop: spacing.xs,
  },
  tempBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: rounded.sm,
    borderWidth: 1,
    backgroundColor: colors.surfaceHover,
  },
  tempDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xxs,
    backgroundColor: colors.textMuted,
  },
  tempBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  detailRow: {
    marginTop: spacing.xs,
    gap: spacing.xxs,
  },
  freeText: {
    ...typography.bodySm,
    color: colors.textMuted,
  },
  dockerText: {
    ...typography.caption,
    color: colors.textMuted,
  },
});