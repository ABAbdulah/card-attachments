/**
 * Design tokens. Components read these through useTheme(); never hardcode
 * colors, spacing or radii in a screen. See DESIGN.md for the rationale.
 */

export type ColorTokens = {
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceTint: string;
  phoneSurface: string;
  phoneBackground: string;
  phoneText: string;
  phoneMuted: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  secondary: string;
  glow: string;
  /** Money saved, cancelled subscriptions, positive progress. */
  success: string;
  /** Streaks, XP, badges. The only "game" color. */
  reward: string;
  danger: string;
  scrim: string;
};

export const darkColors: ColorTokens = {
  background: '#14102B',
  surface: '#211B39',
  surfaceRaised: '#282046',
  surfaceTint: '#2D2451',
  phoneSurface: '#28233D',
  phoneBackground: '#14102B',
  phoneText: '#FBF6EC',
  phoneMuted: '#B7ACD9',
  border: 'rgba(255,255,255,0.12)',
  text: '#FBF6EC',
  textMuted: '#B7ACD9',
  primary: '#FBF6EC',
  onPrimary: '#14102B',
  secondary: '#7C5CE6',
  glow: '#FFB88A',
  success: '#55C99B',
  reward: '#FFB88A',
  danger: '#FF8585',
  scrim: 'rgba(0,0,0,0.68)',
};

export const lightColors: ColorTokens = {
  background: '#F3EEFF',
  surface: '#FFFFFF',
  surfaceRaised: '#EBE4F8',
  surfaceTint: '#E5DCF6',
  phoneSurface: '#28233D',
  phoneBackground: '#14102B',
  phoneText: '#FBF6EC',
  phoneMuted: '#B7ACD9',
  border: '#CEC3E4',
  text: '#1E1745',
  textMuted: '#62587B',
  primary: '#1E1745',
  onPrimary: '#FBF6EC',
  secondary: '#6F50D1',
  glow: '#FFB88A',
  success: '#096B56',
  reward: '#99512D',
  danger: '#A92E39',
  scrim: 'rgba(20,16,43,0.55)',
};

/** 4pt grid. */
export const spacing = {
  xs: 4,
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

/** DM Sans variable face for text, DM Serif Display for headlines and totals. */
export const fonts = {
  display: 'Fraunces',
  regular: 'NunitoSans',
  medium: 'NunitoSans',
  semibold: 'NunitoSans',
  bold: 'NunitoSans',
} as const;

export const typography = {
  display: { fontFamily: fonts.display, fontSize: 42, lineHeight: 50 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 36 },
  heading: { fontFamily: fonts.semibold, fontWeight: '600' as const, fontSize: 18, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontWeight: '400' as const, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.semibold, fontWeight: '600' as const, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.medium, fontWeight: '500' as const, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontWeight: '400' as const, fontSize: 13, lineHeight: 19 },
  overline: { fontFamily: fonts.semibold, fontWeight: '600' as const, fontSize: 12, lineHeight: 16, letterSpacing: 0.6 },
} as const;

export type TypographyVariant = keyof typeof typography;

/** Apply to every money figure so digits do not shift while animating. */
export const tabularNumbers = { fontVariant: ['tabular-nums'] } as const;

export const motion = {
  fast: 150,
  base: 220,
  slow: 320,
  /** Reanimated spring for presses, toggles and celebrations. */
  spring: { damping: 18, stiffness: 220 },
} as const;

export const iconSize = { sm: 16, md: 24, lg: 32 } as const;

/** Minimum touch target (Android 48dp covers the iOS 44pt minimum). */
export const touchTarget = 48;
