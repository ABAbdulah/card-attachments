import { Image, StyleSheet, View } from 'react-native';
import {
  BookOpen,
  Briefcase,
  Clapperboard,
  Cloud,
  Code,
  CreditCard,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  Music,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '../theme';
import { logos } from './logos';

type Props = {
  name: string;
  /** Catalog slug, when the merchant is known. Picks the logo before the name does. */
  slug?: string | null;
  /** Catalog category. Picks the icon shown when there is no logo. */
  category?: string | null;
  color?: string | null;
  size?: number;
  muted?: boolean;
};

/** Brand words that differ from a logo's slug. Every slug, without dashes, is matched too. */
const EXTRA_ALIASES: Record<string, string> = {
  anthropic: 'claude',
  openai: 'openai-api',
  x: 'grok',
  xpremium: 'grok',
  twitter: 'grok',
  codeium: 'windsurf',
  youtube: 'youtube-premium',
  google: 'google-workspace',
  gsuite: 'google-workspace',
  disney: 'disney-plus',
  amazonprime: 'prime-video',
  hbo: 'hbo-max',
  max: 'hbo-max',
  osn: 'osn-plus',
  microsoft: 'microsoft-365',
  playstation: 'playstation-plus',
  amazonwebservices: 'aws',
  kindle: 'kindle-unlimited',
  everand: 'scribd',
  paramount: 'paramount-plus',
};

// Longest first, so "Apple Music" finds apple-music before apple.
const ALIASES: [string, string][] = [
  ...Object.keys(logos).map((slug): [string, string] => [slug.replace(/-/g, ''), slug]),
  ...Object.entries(EXTRA_ALIASES),
].sort((a, b) => b[0].length - a[0].length);

function matches(key: string, alias: string): boolean {
  // Short brand words match only at the start, so "Xero" is not X and "Blender" is not Render.
  if (alias.length >= 7) return key.includes(alias);
  if (alias.length >= 3) return key.startsWith(alias);
  return key === alias;
}

function logoFor(slug: string | null | undefined, name: string): number | undefined {
  if (slug && logos[slug]) return logos[slug];
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const found = ALIASES.find(([alias]) => matches(key, alias));
  return found ? logos[found[1]] : undefined;
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'AI tools': Sparkles,
  Music,
  Video: Clapperboard,
  'Developer & hosting': Code,
  Productivity: Briefcase,
  'Cloud storage': Cloud,
  Learning: GraduationCap,
  Gaming: Gamepad2,
  'Social & dating': Users,
  'Security & VPN': ShieldCheck,
  'Health & fitness': HeartPulse,
  Reading: BookOpen,
  'Shopping & services': ShoppingBag,
};

/** Shows the merchant's bundled logo, or an icon for its category (a card when unknown). */
export function MerchantAvatar({ name, slug, category, color, size = 44, muted }: Props) {
  const { colors } = useTheme();
  const logo = logoFor(slug, name);
  const radius = size / 3;
  const frame = {
    width: size,
    height: size,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  if (logo) {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[frame, styles.logo, muted && styles.muted]}
      >
        <Image source={logo} style={{ width: size, height: size }} resizeMode="cover" />
      </View>
    );
  }

  const Icon = (category && CATEGORY_ICONS[category]) || CreditCard;
  const bg = muted || !color ? colors.surfaceRaised : color;
  const fg = muted ? colors.textMuted : color ? readableOn(color) : colors.secondary;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[frame, { backgroundColor: bg }]}
    >
      <Icon size={size * 0.48} color={fg} strokeWidth={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Logos are opaque squares; white shows only while one loads.
  logo: { backgroundColor: '#FFFFFF' },
  muted: { opacity: 0.45 },
});

function readableOn(hex: string): string {
  const value = hex.replace('#', '');
  if (value.length !== 6) return '#FFFFFF';
  const [r, g, b] = [0, 2, 4].map(
    i => parseInt(value.slice(i, i + 2), 16) / 255,
  ) as [number, number, number];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.6 ? '#1E1745' : '#FFFFFF';
}
