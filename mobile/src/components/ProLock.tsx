import { useNavigation } from '@react-navigation/native';
import { ChevronRight, Lock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { AppText } from './AppText';
import { IconTile } from './List';
import { Surface } from './Surface';

/** Says what Pro would show here. Opens the paywall. */
export function ProLock({ title, body }: { title: string; body: string }) {
  const navigation = useNavigation();
  const { colors, spacing } = useTheme();
  return (
    <Surface
      onPress={() => navigation.navigate('Paywall')}
      accessibilityLabel={`${title}. ${body}`}
      style={[styles.row, { gap: spacing.md + 2 }]}
    >
      <IconTile icon={Lock} tone="reward" />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color="textMuted">
          {body}
        </AppText>
      </View>
      <ChevronRight color={colors.textMuted} size={20} />
    </Surface>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
