import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { initials } from '../lib/format';
import { useTheme } from '../theme';
import { brandMarks } from './brandMarks';
import { AppText } from './AppText';

type Props = {
  name: string;
  color?: string | null;
  size?: number;
  muted?: boolean;
};

const BRAND_MATCHES: [string, string][] = [
  ['netflix', 'netflix'], ['spotify', 'spotify'], ['youtube', 'youtube'],
  ['googledrive', 'googledrive'], ['googleplay', 'googleplay'], ['google', 'google'],
  ['applemusic', 'applemusic'], ['appletv', 'appletv'], ['apple', 'apple'], ['icloud', 'apple'],
  ['anthropic', 'anthropic'], ['claude', 'anthropic'], ['notion', 'notion'],
  ['github', 'github'], ['vercel', 'vercel'], ['zoom', 'zoom'], ['dropbox', 'dropbox'], ['chatgpt', 'openai'], ['openai', 'openai'],
  ['adobe', 'adobe'], ['canva', 'canva'], ['amazonprime', 'amazonprime'], ['primevideo', 'primevideo'],
  ['microsoft', 'microsoft'], ['linkedin', 'linkedin'],
  ['discord', 'discord'], ['instagram', 'instagram'],
  ['facebook', 'facebook'], ['tiktok', 'tiktok'], ['twitch', 'twitch'],
  ['figma', 'figma'], ['steam', 'steam'], ['playstation', 'playstation'],
  ['squarespace', 'squarespace'], ['grammarly', 'grammarly'], ['nordvpn', 'nordvpn'],
  ['protonmail', 'protonmail'], ['coursera', 'coursera'], ['duolingo', 'duolingo'],
  ['stripe', 'stripe'], ['paypal', 'paypal'], ['hbo', 'hbo'], ['max', 'max'],
  ['medium', 'medium'],
];

function brandFor(name: string) {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (key === 'x' || key.startsWith('xpremium')) return brandMarks.x;
  if (key.includes('googleone')) return brandMarks.google;
  if (key.includes('amazon')) return brandMarks.amazonprime;
  const slug = BRAND_MATCHES.find(([part]) => key.includes(part))?.[1];
  return slug ? brandMarks[slug] : undefined;
}

/** Uses a bundled Simple Icon where available and coloured initials as the offline fallback. */
export function MerchantAvatar({ name, color, size = 44, muted }: Props) {
  const { colors, fonts } = useTheme();
  const brand = muted ? undefined : brandFor(name);
  const bg = muted ? colors.surfaceRaised : color ?? brand?.color ?? colors.surfaceRaised;
  const fg = muted ? colors.textMuted : brand || color ? readableOn(bg) : colors.secondary;
  const logoSize = size * 0.56;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 3,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      {brand ? (
        <Svg width={logoSize} height={logoSize} viewBox="0 0 24 24">
          {brand.paths.map((d, i) => <Path key={i} d={d} fill={fg} />)}
        </Svg>
      ) : (
        <AppText
          style={{
            color: fg,
            fontFamily: fonts.bold,
            fontWeight: '700',
            fontSize: size * 0.36,
            lineHeight: size * 0.46,
          }}
        >
          {initials(name)}
        </AppText>
      )}
    </View>
  );
}

function readableOn(hex: string): string {
  const value = hex.replace('#', '');
  if (value.length !== 6) return '#FFFFFF';
  const [r, g, b] = [0, 2, 4].map(
    i => parseInt(value.slice(i, i + 2), 16) / 255,
  ) as [number, number, number];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.6 ? '#1E1745' : '#FFFFFF';
}
