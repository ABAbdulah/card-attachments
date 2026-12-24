import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { api, errorMessage } from '../../api/client';
import type { Session, User } from '../../api/types';
import { AppText } from '../../components/AppText';
import { LinkText } from '../../components/List';
import { PageTitle, Screen } from '../../components/Screen';
import { haptics } from '../../lib/haptics';
import type { AuthScreenProps } from '../../navigation/types';
import { useSession } from '../../store/session';
import { useTheme } from '../../theme';

const LENGTH = 6;
const RESEND_SECONDS = 30;

export function CodeScreen({ route, navigation }: AuthScreenProps<'Code'>) {
  const { email, devCode: initialDevCode } = route.params;
  const { colors, radius, spacing } = useTheme();
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState(initialDevCode);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const signIn = useSession(s => s.signIn);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(w => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = useMutation({
    mutationFn: (value: string) =>
      api<Session & { user: User }>('/auth/otp/verify', {
        method: 'POST',
        body: { email, code: value },
        auth: false,
      }),
    onSuccess: async ({ accessToken, refreshToken }) => {
      haptics.success();
      await signIn({ accessToken, refreshToken });
    },
    onError: () => {
      haptics.warning();
      setCode('');
    },
  });

  const resend = useMutation({
    mutationFn: () =>
      api<{ devCode?: string }>('/auth/otp/request', {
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
    if (digits.length === LENGTH) verify.mutate(digits);
  };

  return (
    <Screen leading="back">
      <View style={{ gap: spacing.sm }}>
        <PageTitle
          title="Check your email"
          body={
            <>
              We sent a 6-digit code to{'\n'}
              <AppText variant="bodyStrong">{email}</AppText>
            </>
          }
        />
        <LinkText label="Wrong address?" onPress={navigation.goBack} />
      </View>
      <Pressable onPress={() => input.current?.focus()} accessible={false}>
        <View style={[styles.boxes, { gap: spacing.sm }]}>
          {Array.from({ length: LENGTH }, (_, i) => {
            const active = i === code.length && !verify.isPending;
            return (
              <View
                key={i}
                style={[
                  styles.box,
                  {
                    borderRadius: radius.md,
                    backgroundColor: colors.surface,
                    borderColor: verify.isError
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
      {verify.error ? (
        <AppText variant="caption" color="danger" accessibilityRole="alert">
          {errorMessage(verify.error)}
        </AppText>
      ) : null}

      <View style={{ gap: spacing.sm }}>
        <AppText variant="body" color="textMuted">
          {verify.isPending
            ? 'Signing you in…'
            : 'It signs you in as soon as you type the last digit.'}
        </AppText>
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
