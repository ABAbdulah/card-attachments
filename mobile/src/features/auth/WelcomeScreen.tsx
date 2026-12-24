import { Mail } from 'lucide-react-native';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import type { AuthScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme';
import { WelcomePhone } from './WelcomePhone';

export function WelcomeScreen({ navigation }: AuthScreenProps<'Welcome'>) {
  const { colors, spacing } = useTheme();
  const { width } = useWindowDimensions();
  return (
    <Screen
      footer={
        <View style={{ gap: spacing.md }}>
          <Button
            label="Continue with email"
            icon={Mail}
            onPress={() => navigation.navigate('Email')}
          />
          <AppText variant="caption" color="textMuted" align="center">
            New or returning, we send you a code. No password.
          </AppText>
        </View>
      }
    >
      <View style={[styles.content, { gap: spacing.lg }]}>
        <Svg width={width} height={390} style={styles.glow}>
          <Defs>
            <RadialGradient id="welcomeGlow" cx="50%" cy="50%" r="50%">
              <Stop
                offset="0"
                stopColor={colors.secondary}
                stopOpacity="0.34"
              />
              <Stop
                offset="1"
                stopColor={colors.secondary}
                stopOpacity="0"
              />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={390} fill="url(#welcomeGlow)" />
        </Svg>
        <View style={[styles.wordmark, { gap: spacing.sm }]}>
          <Image
            source={require('../../../assets/brand/cardsweep-icon.png')}
            style={styles.logo}
            accessibilityIgnoresInvertColors
          />
          <AppText variant="title">CardSweep</AppText>
        </View>
        <AppText
          variant="display"
          align="center"
          accessibilityRole="header"
          style={styles.headline}
        >
          Catch the charges you forgot.
        </AppText>
        <WelcomePhone />
        <AppText variant="caption" color="textMuted" align="center">
          Sample alerts
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'space-between' },
  glow: { position: 'absolute', top: 0, left: -20 },
  wordmark: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center' },
  logo: { width: 38, height: 38 },
  headline: { maxWidth: 340, alignSelf: 'center' },
});
