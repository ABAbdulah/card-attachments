import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Mascot } from '../../components/Mascot';
import { Screen } from '../../components/Screen';
import type { AuthScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme';
import { WelcomePhone } from './WelcomePhone';

export function WelcomeScreen({ navigation }: AuthScreenProps<'Welcome'>) {
  const { colors, spacing } = useTheme();
  return (
    <Screen
      footer={
        <View style={{ gap: spacing.xs }}>
          <Button label="Get started" onPress={() => navigation.navigate('Email')} />
          <Pressable
            onPress={() => navigation.navigate('Email')}
            accessibilityRole="button"
            accessibilityLabel="I already have an account"
            style={styles.secondaryAction}
          >
            <AppText variant="label" color="textMuted">I already have an account</AppText>
          </Pressable>
        </View>
      }
    >
      <View style={styles.content}>
        <Svg width="100%" height={390} style={styles.glow}>
          <Defs>
            <RadialGradient id="welcomeGlow" cx="50%" cy="45%" r="65%">
              <Stop offset="0" stopColor={colors.secondary} stopOpacity="0.26" />
              <Stop offset="1" stopColor={colors.background} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#welcomeGlow)" />
        </Svg>
        <View style={[styles.wordmark, { gap: spacing.sm }]}>
          <Mascot size={38} />
          <AppText variant="title">CardSweep</AppText>
        </View>
        <AppText variant="display" accessibilityRole="header" style={styles.headline}>
          Catch the charges you forgot.
        </AppText>
        <WelcomePhone />
        <AppText variant="caption" color="textMuted" align="center">
          Sample alerts. Your renewal amounts may differ.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'space-between', position: 'relative', alignItems: 'stretch', paddingBottom: 4 },
  glow: { position: 'absolute', top: -72, left: -24 },
  wordmark: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center' },
  headline: { textAlign: 'center', fontSize: 34, lineHeight: 40, maxWidth: 340, alignSelf: 'center' },
  secondaryAction: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
