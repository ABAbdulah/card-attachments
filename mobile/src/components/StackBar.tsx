import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

const DARK = ['#7C5CE6', '#B09BF2', '#5A4A8F', '#8F7FC4', '#43366F'];
const LIGHT = ['#6F50D1', '#A58FE6', '#CDBFF0', '#8E7BC4', '#E0D6F6'];

/**
 * The colour of each part of the bar: shades of the brand purple, strongest for
 * the largest share. Parts after the fifth are small and share the last shade.
 */
export function useShade(): (index: number) => string {
  const { isDark } = useTheme();
  const shades = isDark ? DARK : LIGHT;
  return index => shades[Math.min(index, shades.length - 1)]!;
}

/** One bar split by share. The rows next to it carry the names and amounts. */
export function StackBar({ parts }: { parts: number[] }) {
  const shade = useShade();
  return (
    <View style={styles.bar} importantForAccessibility="no-hide-descendants">
      {parts.map((value, i) => (
        <View
          key={i}
          style={[
            styles.part,
            { flex: value, backgroundColor: shade(i) },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 3, height: 14 },
  part: { borderRadius: 4, minWidth: 6 },
});
