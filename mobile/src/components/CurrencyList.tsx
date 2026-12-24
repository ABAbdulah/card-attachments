import { Check } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { AppText } from './AppText';
import { List } from './List';
import { Sheet } from './Sheet';

/** The currencies the API can convert. */
export const CURRENCIES: { code: string; name: string }[] = [
  { code: 'PKR', name: 'Pakistani rupee' },
  { code: 'USD', name: 'US dollar' },
  { code: 'AED', name: 'UAE dirham' },
  { code: 'SAR', name: 'Saudi riyal' },
  { code: 'GBP', name: 'British pound' },
  { code: 'EUR', name: 'Euro' },
  { code: 'INR', name: 'Indian rupee' },
  { code: 'BDT', name: 'Bangladeshi taka' },
  { code: 'QAR', name: 'Qatari riyal' },
  { code: 'CAD', name: 'Canadian dollar' },
  { code: 'AUD', name: 'Australian dollar' },
  { code: 'TRY', name: 'Turkish lira' },
];

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  value: string;
  onChange: (code: string) => void;
};

export function CurrencySheet({
  visible,
  onClose,
  title = 'Currency',
  value,
  onChange,
}: Props) {
  const { colors, spacing } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <ScrollView style={styles.scroll} accessibilityRole="radiogroup">
        <List>
          {CURRENCIES.map(c => {
            const selected = c.code === value;
            return (
              <Pressable
                key={c.code}
                onPress={() => onChange(c.code)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${c.name}, ${c.code}`}
                style={({ pressed }) => [
                  styles.row,
                  { gap: spacing.md },
                  pressed && { backgroundColor: colors.surfaceRaised },
                ]}
              >
                <AppText
                  variant="bodyStrong"
                  color={selected ? 'link' : 'text'}
                  style={styles.code}
                >
                  {c.code}
                </AppText>
                <AppText
                  variant="body"
                  color={selected ? 'text' : 'textMuted'}
                  style={styles.flex}
                >
                  {c.name}
                </AppText>
                {selected ? <Check color={colors.link} size={20} /> : null}
              </Pressable>
            );
          })}
        </List>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  code: { width: 48 },
});
