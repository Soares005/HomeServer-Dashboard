import { View, StyleSheet, Text } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, typography, chartColors } from '@/theme';

interface DonutChartProps {
  allowed: number;
  blocked: number;
  size?: number;
  strokeWidth?: number;
}

/**
 * Donut chart - dual series with rounded caps
 * Uses 110px diameter, 10px stroke per DESIGN.md, chartColors for series
 */
export function DonutChart({
  allowed,
  blocked,
  size = 110,
  strokeWidth = 10,
}: DonutChartProps) {
  const total = Math.max(1, allowed + blocked);
  const blockedRatio = blocked / total;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const blockedDash = blockedRatio * circumference;
  const allowedDash = circumference - blockedDash;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.border}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={chartColors.cpu}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${allowedDash} ${circumference}`}
          strokeDashoffset={0}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        {blocked > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={chartColors.ram}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${blockedDash} ${circumference}`}
            strokeDashoffset={-allowedDash}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.donutCenterText]} pointerEvents="none">
        <Text style={[typography.numericMd, { color: colors.textPrimary }]}>
          {(blockedRatio * 100).toFixed(1)}%
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>FILTRADO</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  donutCenterText: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});