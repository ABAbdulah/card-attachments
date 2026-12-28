import { useMutation } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Mascot } from '../../components/Mascot';
import { startUpdate } from '../../lib/playStore';
import { useTheme } from '../../theme';

/** Takes the place of the whole app while Google Play has a newer version. There is no way past it. */
export function UpdateScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const update = useMutation({ mutationFn: startUpdate });

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + spacing.xl,
          paddingBottom: insets.bottom + spacing.lg,
          paddingHorizontal: spacing.xl - 4,
        },
      ]}
    >
      <View style={[styles.message, { gap: spacing.md }]}>
        <Mascot size={112} expression="happy" />
        <AppText variant="title" align="center" accessibilityRole="header">
          Update CardSweep
        </AppText>
        <AppText
          variant="body"
          color="textMuted"
          align="center"
          style={styles.body}
        >
          A new version is ready. Update to keep using the app. Your account and
          your subscriptions stay as they are.
        </AppText>
        {update.error ? (
          <AppText
            variant="body"
            color="danger"
            align="center"
            accessibilityRole="alert"
            style={styles.body}
          >
            Google Play did not open. Open it yourself and update CardSweep
            there.
          </AppText>
        ) : null}
      </View>
      <Button
        label="Update now"
        loading={update.isPending}
        onPress={() => update.mutate()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { maxWidth: 320 },
});
