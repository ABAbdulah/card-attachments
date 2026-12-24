import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { api, errorMessage } from '../../api/client';
import type { Session, User } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { LinkText } from '../../components/List';
import { PasswordInput } from '../../components/PasswordInput';
import { PageTitle, Screen } from '../../components/Screen';
import { haptics } from '../../lib/haptics';
import type { AuthScreenProps } from '../../navigation/types';
import { useSession } from '../../store/session';
import { useTheme } from '../../theme';
import { MIN_PASSWORD, newPasswordError } from './validation';

const LENGTH = 6;
const RESEND_SECONDS = 30;

/** The emailed code and the new password on one screen. Saving signs the user in. */
export function ResetScreen({ route, navigation }: AuthScreenProps<'Reset'>) {
  const { email, devCode: initialDevCode } = route.params;
  const { colors, radius, spacing } = useTheme();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const [devCode, setDevCode] = useState(initialDevCode);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  const signIn = useSession(s => s.signIn);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(w => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const save = useMutation({
    mutationFn: () =>
      api<Session & { user: User }>('/auth/password/reset', {
        method: 'POST',
        body: { email, code, password },
        auth: false,
      }),
    onSuccess: async ({ accessToken, refreshToken }) => {
      haptics.success();
      await signIn({ accessToken, refreshToken });
    },
    onError: () => {
      haptics.warning();
      setCode('');
      input.current?.focus();
    },
  });

  const resend = useMutation({
    mutationFn: () =>
      api<{ devCode?: string }>('/auth/password/forgot', {
        method: 'POST',
        body: { email },
        auth: false,
      }),
    onSuccess: res => {
      setWait(RESEND_SECONDS);
      setDevCode(res.devCode);
    },
  });

  const onChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, LENGTH);
    setCode(digits);
    if (digits.length === LENGTH) passwordField.current?.focus();
  };

  const badCode = code.length < LENGTH;
  const badPassword = newPasswordError(password);
  const submit = () => {
    setTried(true);
    if (!badCode && !badPassword && !save.isPending) save.mutate();
  };

  const codeError = save.error
    ? errorMessage(save.error)
    : tried && badCode
    ? 'Type the 6 digits from the email.'
    : null;

  return (
    <Screen
      leading="back"
      footer={
        <Button
          label="Save and sign in"
          onPress={submit}
          loading={save.isPending}
        />
      }
    >
      <View style={{ gap: spacing.sm }}>
        <PageTitle
          title="Check your email"
          body={
            <>
              If this address has an account, a 6-digit code is on its way to{'\n'}
              <AppText variant="bodyStrong">{email}</AppText>
            </>
          }
        />
        <LinkText label="Wrong address?" onPress={navigation.goBack} />
      </View>
      <Pressable onPress={() => input.current?.focus()} accessible={false}>
        <View style={[styles.boxes, { gap: spacing.sm }]}>
          {Array.from({ length: LENGTH }, (_, i) => {
            const active = i === code.length && !save.isPending;
            return (
              <View
                key={i}
                style={[
                  styles.box,
                  {
                    borderRadius: radius.md,
                    backgroundColor: colors.surface,
                    borderColor: codeError
                      ? colors.danger
                      : active
                      ? colors.primary
                      : colors.border,
                  },
                ]}
              >
                <AppText variant="title" tabular>
                  {code[i] ?? ''}
                </AppText>
              </View>
            );
          })}
        </View>
      </Pressable>
      <TextInput
        ref={input}
        value={code}
        onChangeText={onChange}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus
        maxLength={LENGTH}
        accessibilityLabel="6-digit code"
        style={styles.hidden}
      />
      {codeError ? (
        <AppText variant="caption" color="danger" accessibilityRole="alert">
          {codeError}
        </AppText>
      ) : null}
      <PasswordInput
        ref={passwordField}
        kind="new"
        label="New password"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
        returnKeyType="go"
        helper={`At least ${MIN_PASSWORD} characters`}
        error={tried ? badPassword : null}
      />

      <View style={{ gap: spacing.sm }}>
        {wait > 0 ? (
          <AppText variant="body" color="textMuted" tabular>
            New code in {wait} s
          </AppText>
        ) : (
          <LinkText
            label={resend.isPending ? 'Sending…' : 'Send a new code'}
            onPress={() => {
              if (!resend.isPending) resend.mutate();
            }}
          />
        )}
        {resend.error ? (
          <AppText variant="caption" color="danger" accessibilityRole="alert">
            {errorMessage(resend.error)}
          </AppText>
        ) : null}
      </View>

      {devCode ? (
        <Pressable
          onPress={() => onChange(devCode)}
          accessibilityRole="button"
          style={[
            styles.dev,
            {
              borderColor: colors.reward,
              borderRadius: radius.md,
              padding: spacing.md,
            },
          ]}
        >
          <AppText variant="caption" color="reward">
            Development server: no email is sent. Your code is {devCode}. Tap to
            fill it in.
          </AppText>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', justifyContent: 'space-between' },
  box: {
    flex: 1,
    aspectRatio: 0.85,
    maxHeight: 64,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  dev: { borderWidth: 1, borderStyle: 'dashed' },
});
