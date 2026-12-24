import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../theme';

type Props = { size?: number; expression?: 'happy' | 'sleepy' | 'celebrating' };

/** Small original card character built from the CardSweep ring and check mark. */
export function Mascot({ size = 64, expression = 'happy' }: Props) {
  const { colors } = useTheme();
  const sleepy = expression === 'sleepy';
  const celebrating = expression === 'celebrating';
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" accessibilityLabel="CardSweep mascot">
      <Circle cx={40} cy={40} r={35} fill="none" stroke={colors.glow} strokeWidth={3} strokeDasharray="94 126" strokeLinecap="round" transform="rotate(-55 40 40)" />
      <Rect x={17} y={22} width={46} height={38} rx={12} fill={colors.text} />
      {sleepy ? (
        <Path d="M27 39q5 5 10 0m6 0q5 5 10 0" fill="none" stroke={colors.background} strokeWidth={3} strokeLinecap="round" />
      ) : (
        <>
          <Circle cx={33} cy={39} r={2.8} fill={colors.background} />
          <Circle cx={48} cy={39} r={2.8} fill={colors.background} />
        </>
      )}
      <Path d={sleepy ? 'M35 49q5-3 10 0' : 'M34 48q6 7 12 0'} fill="none" stroke={colors.background} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M21 30h38" fill="none" stroke={colors.secondary} strokeWidth={2.4} strokeLinecap="round" opacity={0.8} />
      {celebrating ? (
        <>
          <Path d="M13 17v7m-3.5-3.5h7M65 58v7m-3.5-3.5h7" stroke={colors.glow} strokeWidth={2.5} strokeLinecap="round" />
          <Circle cx={66} cy={18} r={2.2} fill={colors.glow} />
        </>
      ) : null}
    </Svg>
  );
}
