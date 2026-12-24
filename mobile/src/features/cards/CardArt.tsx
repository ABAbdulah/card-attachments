import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { Card } from '../../api/types';
import { AppText } from '../../components/AppText';
import { formatDay } from '../../lib/format';

// In points, because a percentage would be measured inside the card's padding.
const WIDTH = 158;
const HEIGHT = 100;

/** The user's card as a small picture. The colours are fixed: a card looks the same in both themes. */
export function CardArt({ card }: { card: Card }) {
  const detail = [
    card.last4,
    card.coveredUntil && `to ${formatDay(card.coveredUntil)}`,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={`${card.nickname}${
        card.coveredUntil ? `, scanned to ${formatDay(card.coveredUntil)}` : ''
      }`}
    >
      <Svg width={WIDTH} height={HEIGHT} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="cardArt" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#8768EC" />
            <Stop offset="1" stopColor="#4B33A0" />
          </LinearGradient>
        </Defs>
        <Rect width={WIDTH} height={HEIGHT} fill="url(#cardArt)" />
      </Svg>
      <View style={styles.chip} />
      <View>
        <AppText variant="label" style={styles.name} numberOfLines={1}>
          {card.nickname}
        </AppText>
        {detail ? (
          <AppText
            variant="overline"
            style={styles.detail}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
          >
            {detail}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: WIDTH,
    height: HEIGHT,
    borderRadius: 14,
    overflow: 'hidden',
    padding: 14,
    justifyContent: 'space-between',
  },
  chip: { width: 26, height: 19, borderRadius: 5, backgroundColor: '#FFB88A' },
  name: { color: '#FFFFFF' },
  detail: { color: '#EDE7FF' },
});
