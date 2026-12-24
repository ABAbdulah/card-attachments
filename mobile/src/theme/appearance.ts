import { Appearance as Native } from 'react-native';
import { getPrefs, setPrefs, type Prefs } from '../lib/prefs';

export type Appearance = Prefs['appearance'];

export const APPEARANCES: { value: Appearance; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** Applies the saved choice. Call before the first screen, so it does not open in the wrong colours. */
export async function restoreAppearance() {
  const { appearance } = await getPrefs();
  if (appearance !== 'auto') Native.setColorScheme(appearance);
}

/** 'auto' follows the phone's own setting. useTheme() picks up the change by itself. */
export function chooseAppearance(appearance: Appearance) {
  Native.setColorScheme(appearance);
  return setPrefs({ appearance });
}
