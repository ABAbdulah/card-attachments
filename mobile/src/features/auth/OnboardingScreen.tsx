import { Check, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { useUpdateMe } from '../../api/queries';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { CURRENCIES, CurrencySheet } from '../../components/CurrencyList';
import { ListRow } from '../../components/List';
import { PageTitle, Screen } from '../../components/Screen';
import { setPrefs } from '../../lib/prefs';
import { guessCurrency } from '../../lib/region';
import { toast } from '../../store/ui';
import { useTheme } from '../../theme';

const OFTEN_USED = ['USD', 'AED', 'PKR'];

export function OnboardingScreen() {
  const { colors, spacing } = useTheme();
  const [guess] = useState(() => guessCurrency());
  const [currency, setCurrency] = useState(guess);
  const [touched, setTouched] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const update = useUpdateMe();

  const pick = (code: string) => {
    setCurrency(code);
    setTouched(true);
  };

  const others = OFTEN_USED.filter(code => code !== guess).slice(0, 2);
  // One picked from the full list joins the short one, so the choice stays visible.
  if (currency !== guess && !others.includes(currency)) others.unshift(currency);

  const save = () =>
    update.mutate(
      { homeCurrency: currency, onboarded: true },
      {
        onError: e => toast(errorMessage(e), 'error'),
      },
    );

  return (
    <Screen
      footer={
        <Button
          label={`Continue with ${currency}`}
          loading={update.isPending}
          onPress={async () => {
            // Saved first: this screen goes away as soon as the account is updated.
            await setPrefs({ currencyGuessed: !touched }).catch(
              () => undefined,
            );
            save();
          }}
        />
      }
    >
      <View style={{ paddingTop: spacing.xl }}>
        <PageTitle
          title="Which currency do you pay in?"
          body="Prices show what your bank really takes."
        />
      </View>

      <View style={{ gap: spacing.md }} accessibilityRole="radiogroup">
        <AppText variant="label" color="textMuted">
          From your phone’s region
        </AppText>
        <Option code={guess} selected={currency === guess} onPress={pick} />
      </View>

      <View style={{ gap: spacing.md }} accessibilityRole="radiogroup">
        <AppText variant="label" color="textMuted">
          Often used
        </AppText>
        {others.map(code => (
          <Option
            key={code}
            code={code}
            selected={currency === code}
            onPress={pick}
          />
        ))}
      </View>

      <ListRow
        title={`All ${CURRENCIES.length} currencies`}
        trailing={<ChevronRight color={colors.textMuted} size={20} />}
        onPress={() => setAllOpen(true)}
      />

      <AppText variant="caption" color="textMuted">
        {touched
          ? 'You can change this later in Settings.'
          : 'If your first statement is in another currency, we switch to that one.'}
      </AppText>

      <CurrencySheet
        visible={allOpen}
        onClose={() => setAllOpen(false)}
        value={currency}
        onChange={code => {
          pick(code);
          setAllOpen(false);
        }}
      />
    </Screen>
  );
}

function Option({
  code,
  selected,
  onPress,
}: {
  code: string;
  selected: boolean;
  onPress: (code: string) => void;
}) {
  const { colors, spacing, radius } = useTheme();
  const name = CURRENCIES.find(c => c.code === code)?.name ?? code;
  return (
    <Pressable
      onPress={() => onPress(code)}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${name}, ${code}`}
      style={[
        styles.option,
        {
          gap: spacing.md + 2,
          paddingHorizontal: spacing.lg,
          borderRadius: radius.lg,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.surfaceTint : colors.surface,
        },
      ]}
    >
      <View
        style={[
          styles.radio,
          {
            borderColor: selected ? colors.primary : colors.textMuted,
            backgroundColor: selected ? colors.primary : 'transparent',
          },
        ]}
      >
        {selected ? (
          <Check color={colors.onPrimary} size={14} strokeWidth={3} />
        ) : null}
      </View>
      <AppText variant="bodyStrong" style={styles.flex}>
        {name}
      </AppText>
      <AppText variant="bodyStrong" color="textMuted">
        {code}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    borderWidth: 2,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
