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
  /** The empty part of a progress bar. */
  track: string;
  text: string;
  textMuted: string;
  /** Main buttons, selected states and switched-on controls. */
  primary: string;
  onPrimary: string;
  secondary: string;
  /** Purple that stays readable as text and small icons. */
  link: string;
  glow: string;
  /** Money saved, cancelled subscriptions, positive progress. */
  success: string;
  /** Free trials, price rises, levels and badges. */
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
  track: '#352C58',
  text: '#FBF6EC',
  textMuted: '#B7ACD9',
  primary: '#7C5CE6',
  onPrimary: '#FFFFFF',
  secondary: '#7C5CE6',
  link: '#C3B4FF',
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
  track: '#DCD1F1',
  text: '#1E1745',
  textMuted: '#62587B',
  primary: '#6F50D1',
  onPrimary: '#FFFFFF',
  secondary: '#6F50D1',
  link: '#5A3DB8',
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

/**
 * Plus Jakarta Sans, one file per weight. React Native on Android draws a variable
 * font only at its default weight, so weights must be separate files. Never add
 * fontWeight next to these: Android would then look for another file or fake a bold.
 */
export const fonts = {
  display: 'PlusJakartaSans-Bold',
  regular: 'PlusJakartaSans-Regular',
  medium: 'PlusJakartaSans-Medium',
  semibold: 'PlusJakartaSans-SemiBold',
  bold: 'PlusJakartaSans-Bold',
} as const;

export const typography = {
  /** The one big money figure on a screen. */
  money: { fontFamily: fonts.display, fontSize: 42, lineHeight: 52, letterSpacing: -1 },
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, letterSpacing: -0.8 },
  /** A second-level money figure. */
  figure: { fontFamily: fonts.display, fontSize: 30, lineHeight: 38, letterSpacing: -0.6 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 31, letterSpacing: -0.5 },
  /** Screen name in the one-line header. */
  screen: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19 },
  overline: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.4 },
} as const;

export type TypographyVariant = keyof typeof typography;

/** Apply to every money figure so digits do not shift while animating. */
export const tabularNumbers = { fontVariant: ['tabular-nums'] } as const;

export const motion = {
  fast: 150,
  base: 220,
  slow: 320,
  /**
   * Reanimated spring for presses, toggles and celebrations. Always set mass:
   * Reanimated 4 defaults it to 4, which makes these values wobble for seconds.
   */
  spring: { damping: 18, stiffness: 220, mass: 1 },
} as const;

/** Brand colours that all show up on the dark scrim behind a celebration, in either theme. */
export const confettiColors = [
  '#FFB88A',
  '#6F50D1',
  '#F3EEFF',
  '#FFFFFF',
] as const;

export const iconSize = { sm: 16, md: 24, lg: 32 } as const;

/** Minimum touch target (Android 48dp covers the iOS 44pt minimum). */
export const touchTarget = 48;
