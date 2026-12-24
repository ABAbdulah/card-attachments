import {
  errorCodes,
  isErrorWithCode,
  pick,
  types,
} from '@react-native-documents/picker';
import {
  Check,
  CircleAlert,
  CreditCard,
  KeyRound,
  RotateCw,
  ShieldCheck,
  Upload,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError, errorMessage } from '../../api/client';
import {
  useCards,
  useImportStatement,
  useMe,
  useUpdateMe,
  type PickedFile,
} from '../../api/queries';
import type { ImportResult } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import {
  LinkText,
  List,
  ListRow,
  Notice,
  Section,
  Steps,
} from '../../components/List';
import { PageTitle, Screen } from '../../components/Screen';
import { Sheet } from '../../components/Sheet';
import { formatDay } from '../../lib/format';
import { haptics } from '../../lib/haptics';
import { getPrefs, setPrefs } from '../../lib/prefs';
import type { AppScreenProps } from '../../navigation/types';
import { toast } from '../../store/ui';
import { useTheme } from '../../theme';
import { ScanAlerts } from './ScanAlerts';
import { ScanArt } from './ScanArt';

const MAX_BYTES = 10 * 1024 * 1024;

export function ImportScreen({ navigation }: AppScreenProps<'Import'>) {
  const { colors, spacing } = useTheme();
  const cards = useCards();
  const upload = useImportStatement();
  const followStatement = useFollowStatementCurrency();
  const [file, setFile] = useState<PickedFile | null>(null);
  const [cardId, setCardId] = useState<string | undefined>();
  const [cardOpen, setCardOpen] = useState(false);
  const [passwordPrompt, setPasswordPrompt] = useState<
    'required' | 'incorrect' | null
  >(null);
  const [password, setPassword] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<{
    text: string;
    tryCsv?: boolean;
    /** The file never arrived, so the same one can be sent again. */
    notSent?: boolean;
  } | null>(null);

  const send = (picked: PickedFile, pdfPassword?: string) => {
    setError(null);
    upload.mutate(
      { file: picked, password: pdfPassword, cardId },
      {
        onSuccess: async res => {
          haptics.success();
          setPassword('');
          await followStatement(res);
          if (res.candidates.length)
            navigation.replace('Review', {
              scan: { charges: res.statement.charges, alerts: res.alerts },
            });
          else setResult(res);
        },
        onError: err => {
          const code = err instanceof ApiError ? err.code : null;
          if (code === 'PASSWORD_REQUIRED' || code === 'PASSWORD_INCORRECT') {
            setPasswordPrompt(
              code === 'PASSWORD_REQUIRED' ? 'required' : 'incorrect',
            );
            return;
          }
          if (code === 'PLAN_LIMIT') {
            navigation.replace('Paywall', { reason: errorMessage(err) });
            return;
          }
          haptics.warning();
          setError({
            text: errorMessage(err),
            tryCsv: code === 'UNSUPPORTED_FORMAT',
            notSent: code === 'NETWORK' || code === 'TIMEOUT',
          });
        },
      },
    );
  };

  const choose = async () => {
    try {
      const [picked] = await pick({
        type: [types.pdf, types.csv, types.plainText],
        mode: 'import',
      });
      if (!picked) return;
      if (picked.size && picked.size > MAX_BYTES) {
        setError({
          text: 'That file is larger than 10 MB. Download a shorter period from your bank.',
        });
        return;
      }
      const next = {
        uri: picked.uri,
        name: picked.name ?? 'statement',
        type: picked.type ?? 'application/pdf',
      };
      setFile(next);
      send(next);
    } catch (err) {
      if (isErrorWithCode(err) && err.code === errorCodes.OPERATION_CANCELED)
        return;
      toast(errorMessage(err), 'error');
    }
  };

  const openFile = () => {
    if (!file || !password) return;
    setPasswordPrompt(null);
    send(file, password);
  };

  if (result)
    return (
      <NothingNew
        result={result}
        onClose={() => navigation.goBack()}
        onCards={() => navigation.navigate('Tabs', { screen: 'Cards' })}
      />
    );

  if (upload.isPending) return <Reading fileName={file?.name} />;

  const card = cards.data?.cards.find(c => c.id === cardId);

  return (
    <Screen
      leading="close"
      footer={
        <View style={{ gap: spacing.md }}>
          {error?.notSent && file ? (
            <Button
              label="Try again"
              icon={RotateCw}
              onPress={() => send(file, password || undefined)}
            />
          ) : null}
          <Button
            label={error ? 'Choose another file' : 'Choose statement file'}
            variant={error?.notSent ? 'secondary' : 'primary'}
            icon={Upload}
            onPress={choose}
          />
          <AppText variant="caption" color="textMuted" align="center">
            PDF or CSV, up to 10 MB
          </AppText>
        </View>
      }
    >
      {error ? (
        <Notice icon={CircleAlert} iconTone="danger">
          <AppText variant="bodyStrong" accessibilityRole="alert">
            {error.notSent
              ? 'Your statement was not sent'
              : 'We couldn’t read that file'}
          </AppText>
          <AppText variant="body" color="textMuted">
            {error.text}
            {error.tryCsv
              ? ' Many banks also offer the same statement as CSV. Try that one.'
              : ''}
          </AppText>
        </Notice>
      ) : (
        <ScanArt />
      )}

      <PageTitle
        title="Scan a statement"
        body="CardSweep finds every charge that repeats. Twelve months finds the most, including yearly plans."
      />

      <Section title="Get the file from your bank">
        <View style={{ marginTop: spacing.md }}>
          <Steps
            steps={[
              'Open your bank app and find Statements.',
              'Choose the last 12 months.',
              'Download it as PDF or CSV.',
            ]}
          />
        </View>
      </Section>

      <Notice icon={ShieldCheck} iconTone="success">
        <AppText variant="body">
          No bank login. The file is read once and deleted. Only card payments
          are kept.
        </AppText>
      </Notice>

      {cards.data?.cards.length ? (
        <ListRow
          leading={<CreditCard color={colors.textMuted} size={20} />}
          title={card ? card.nickname : 'Card found from the file'}
          trailing={
            <LinkText
              label="Change"
              accessibilityLabel="Change the card"
              onPress={() => setCardOpen(true)}
            />
          }
        />
      ) : null}

      <Sheet
        visible={cardOpen}
        onClose={() => setCardOpen(false)}
        title="Which card is this statement for?"
      >
        <List>
          {[
            { id: undefined, nickname: 'Find it from the file' },
            ...(cards.data?.cards ?? []),
          ].map(c => (
            <ListRow
              key={c.id ?? 'auto'}
              title={c.nickname}
              checked={c.id === cardId}
              trailing={
                c.id === cardId ? (
                  <Check color={colors.link} size={20} />
                ) : undefined
              }
              onPress={() => {
                setCardId(c.id);
                setCardOpen(false);
              }}
            />
          ))}
        </List>
      </Sheet>

      <Sheet
        visible={passwordPrompt !== null}
        onClose={() => setPasswordPrompt(null)}
        title="This file has a password"
      >
        <AppText variant="body" color="textMuted">
          Banks often lock statements with a password, such as your date of
          birth or the last digits of your CNIC. It is used once to open the
          file and never stored.
        </AppText>
        <Input
          label="Statement password"
          icon={KeyRound}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoFocus
          error={
            passwordPrompt === 'incorrect'
              ? 'That password did not open the file.'
              : null
          }
          onSubmitEditing={openFile}
        />
        <Button label="Open statement" disabled={!password} onPress={openFile} />
      </Sheet>
    </Screen>
  );
}

/**
 * Until the user picks a currency, ours is a guess from the phone's time zone. The
 * first statement knows better, so totals switch to the currency it is in.
 */
function useFollowStatementCurrency() {
  const me = useMe();
  const update = useUpdateMe();
  return async ({ statement }: ImportResult) => {
    const { currencyGuessed } = await getPrefs();
    const { currency } = statement.card;
    if (!currencyGuessed || !currency) return;
    try {
      if (currency !== me.data?.user.homeCurrency) {
        await update.mutateAsync({ homeCurrency: currency });
        toast(`Totals now show in ${currency}, like your statement.`);
      }
      await setPrefs({ currencyGuessed: false });
    } catch {
      // The scan worked. A total in the guessed currency is no reason to stop here.
    }
  };
}

function Reading({ fileName }: { fileName?: string }) {
  const { spacing } = useTheme();
  return (
    <Screen scroll={false}>
      <View style={[styles.reading, { gap: spacing.xl }]}>
        <ScanArt fast />
        <View style={{ gap: spacing.sm }} accessibilityLiveRegion="polite">
          <AppText variant="title" align="center">
            Reading your statement
          </AppText>
          {fileName ? (
            <AppText
              variant="body"
              color="textMuted"
              align="center"
              numberOfLines={1}
              ellipsizeMode="middle"
            >
              {fileName}
            </AppText>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

function NothingNew({
  result,
  onClose,
  onCards,
}: {
  result: ImportResult;
  onClose: () => void;
  onCards: () => void;
}) {
  const { statement, updatedSubscriptions, alerts } = result;
  const facts: [string, number][] = [
    ['Card payments read', statement.charges],
    ['Shops and services', statement.merchants],
    ['Payments we already had', statement.duplicates],
    ['Subscriptions updated', updatedSubscriptions.length],
  ];
  return (
    <Screen
      leading="close"
      footer={<Button label="Done" onPress={onClose} />}
    >
      <PageTitle
        title="Nothing new to add"
        body={`Everything that repeats in this statement is already on your list. ${
          statement.bank
        }, ${formatDay(statement.periodStart)} to ${formatDay(
          statement.periodEnd,
        )}.`}
      />
      <ScanAlerts alerts={alerts} />
      <List>
        {facts
          .filter(([, count]) => count > 0)
          .map(([label, count]) => (
            <ListRow key={label} title={label} amount={String(count)} />
          ))}
      </List>
      <LinkText label="See everyone who has your card" onPress={onCards} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  reading: { flex: 1, justifyContent: 'center' },
});
