import { View } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors, chartColors, spacing } from '@/theme';

type ChartColorKey = keyof typeof chartColors;

interface SparkLineProps {
  data: number[];
  color?: ChartColorKey;
  height?: number;
  fillOpacity?: number;
}

/**
 * Sparkline chart - gradient fill with line stroke
 * Uses chartColors mapping, 42px height per DESIGN.md, rounded caps
 */
export function SparkLine({
  data,
  color = 'cpu',
  height = 42,
  fillOpacity = 0.15,
}: SparkLineProps) {
  if (!data || data.length < 2) {
    return <View style={{ height }} />;
  }

  const min = Math.min(...data);
  const max = Math.max(...data, min + 1);
  const range = max - min;
  const width = 100;

  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * (height - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${points.join(' L ')}`;
  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;
  const gradId = `grad_${color}`;
  const strokeColor = chartColors[color];

  return (
    <View style={{ height, width: '100%', overflow: 'hidden' }}>
      <Svg height="100%" width="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={strokeColor} stopOpacity={fillOpacity} />
            <Stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
          </LinearGradient>
        </Defs>
        <Path d={areaPath} fill={`url(#${gradId})`} />
        <Path
          d={linePath}
          stroke={strokeColor}
          strokeWidth={1.8}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}