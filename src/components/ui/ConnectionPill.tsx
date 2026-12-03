import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, typography, spacing, rounded, components, semanticColors } from '@/theme';

interface ConnectionPillProps {
  url: string;
  isConnected: boolean;
  onPress: () => void;
}

/**
 * Connection pill - shows API connection status with dot indicator
 * Uses canvasSecondary background, semantic dot colors, textSecondary text
 */
export function ConnectionPill({ url, isConnected, onPress }: ConnectionPillProps) {
  const dotColor = isConnected ? semanticColors.connected : semanticColors.disconnected;

  return (
    <TouchableOpacity style={components.connectionPill} activeOpacity={0.7} onPress={onPress}>
      <View style={[components.connectionDotOnline, { backgroundColor: dotColor }]} />
      <Text style={[typography.caption, { color: colors.textSecondary }]}>
        {url.replace(/^https?:\/\//, '')}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // Styles are now in components.connectionPill from tokens
});