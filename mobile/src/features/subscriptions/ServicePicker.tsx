import { ChevronRight, Plus, Search } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMerchants } from '../../api/queries';
import type { Merchant } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Input } from '../../components/Input';
import { IconTile, List, ListRow, Section } from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { PressableScale } from '../../components/Pressable';
import { Screen } from '../../components/Screen';
import { Skeleton, SkeletonList } from '../../components/States';
import { CADENCE_EACH, formatMoney } from '../../lib/format';
import { useTheme } from '../../theme';

/** Shown as logos before the user types. */
const POPULAR = [
  'netflix',
  'spotify',
  'chatgpt',
  'youtube-premium',
  'claude',
  'apple',
  'canva',
  'google-one',
  'notion',
  'adobe',
  'duolingo',
  'figma',
];

/** Catalog names that are too long for a quarter of the screen. */
const SHORT_NAMES: Record<string, string> = {
  'youtube-premium': 'YouTube',
  apple: 'Apple',
  canva: 'Canva',
  adobe: 'Adobe',
  duolingo: 'Duolingo',
};

type Props = {
  onPick: (merchant: Merchant) => void;
  /** Something that is not in the catalog. The name is what the user typed so far. */
  onCustom: (name: string) => void;
};

export function ServicePicker({ onPick, onCustom }: Props) {
  const { colors, spacing } = useTheme();
  const [query, setQuery] = useState('');
  const typed = query.trim();
  const all = useMerchants('');
  const found = useMerchants(typed);

  const popular = POPULAR.flatMap(
    slug => all.data?.merchants.find(m => m.slug === slug) ?? [],
  );
  const results = found.data?.merchants ?? [];
  const exact = results.some(m => m.name.toLowerCase() === typed.toLowerCase());

  const customRow = (title: string, meta: string) => (
    <ListRow
      key="custom"
      leading={<IconTile icon={Plus} size={44} />}
      title={title}
      meta={meta}
      trailing={<ChevronRight color={colors.textMuted} size={20} />}
      onPress={() => onCustom(typed)}
    />
  );

  return (
    <Screen leading="close" title="Add a subscription">
      <Input
        icon={Search}
        value={query}
        onChangeText={setQuery}
        placeholder="Search services"
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel="Search services"
      />
      {typed ? (
        found.isLoading ? (
          <SkeletonList />
        ) : (
          <List>
            {results.map(m => (
              <ListRow
                key={m.slug}
                leading={
                  <MerchantAvatar
                    name={m.name}
                    slug={m.slug}
                    category={m.category}
                    color={m.brandColor}
                  />
                }
                title={m.name}
                meta={m.category}
                amount={
                  m.typicalPrice && m.typicalCurrency
                    ? formatMoney(m.typicalPrice, m.typicalCurrency, {
                        exact: true,
                      })
                    : undefined
                }
                amountNote={
                  m.typicalCadence
                    ? `usually, ${CADENCE_EACH[m.typicalCadence]}`
                    : undefined
                }
                onPress={() => onPick(m)}
              />
            ))}
            {exact
              ? null
              : customRow(`Add “${typed}”`, 'Not in our list, and that is fine')}
          </List>
        )
      ) : (
        <>
          <Section title="Popular">
            {all.isLoading ? (
              <Skeleton height={270} />
            ) : (
              <View style={[styles.grid, { paddingTop: spacing.md }]}>
                {popular.map(m => (
                  <PressableScale
                    key={m.slug}
                    onPress={() => onPick(m)}
                    accessibilityRole="button"
                    accessibilityLabel={m.name}
                    style={[styles.tile, { gap: spacing.sm }]}
                  >
                    <MerchantAvatar
                      name={m.name}
                      slug={m.slug}
                      category={m.category}
                      color={m.brandColor}
                      size={56}
                    />
                    <AppText variant="caption" align="center" numberOfLines={1}>
                      {SHORT_NAMES[m.slug] ?? m.name}
                    </AppText>
                  </PressableScale>
                ))}
              </View>
            )}
          </Section>
          {customRow('Something else', 'Gym, rent, school fees, a local service')}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 },
  tile: { width: '25%', alignItems: 'center', paddingHorizontal: 4 },
});
