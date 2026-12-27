import { useMutation } from '@tanstack/react-query';
import { Mail } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';
import { api, errorMessage } from '../../api/client';
import type { Session, User } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { LinkText } from '../../components/List';
import { PasswordInput } from '../../components/PasswordInput';
import { PageTitle, Screen } from '../../components/Screen';
import { haptics } from '../../lib/haptics';
import type { AuthScreenProps } from '../../navigation/types';
import { useSession } from '../../store/session';
import { useTheme } from '../../theme';
import { emailError, MIN_PASSWORD, newPasswordError } from './validation';

const COPY = {
  SignUp: {
    title: 'Create your account',
    body: 'Your subscriptions are saved to it, so they follow you to a new phone.',
    button: 'Continue',
    question: 'Have an account?',
    other: 'SignIn',
    otherLabel: 'Sign in',
  },
  SignIn: {
    title: 'Welcome back',
    body: 'Sign in to see your subscriptions.',
    button: 'Sign in',
    question: 'New to CardSweep?',
    other: 'SignUp',
    otherLabel: 'Create account',
  },
} as const;

/**
 * Sign up and sign in: the same two fields, with different words.
 * Signing up first emails a code, and the next screen makes the account.
 */
export function AccountScreen({
  route,
  navigation,
}: AuthScreenProps<'SignUp' | 'SignIn'>) {
  const { spacing } = useTheme();
  const copy = COPY[route.name];
  const isNew = route.name === 'SignUp';
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  const signIn = useSession(s => s.signIn);

  const badEmail = emailError(email);
  const badPassword = isNew
    ? newPasswordError(password)
    : password
    ? null
    : 'Enter your password.';

  const send = useMutation({
    mutationFn: async () => {
      const address = email.trim();
      if (isNew) {
        const { devCode } = await api<{ devCode?: string }>(
          '/auth/signup/code',
          { method: 'POST', body: { email: address }, auth: false },
        );
        navigation.navigate('Verify', { email: address, password, devCode });
        return;
      }
      const { accessToken, refreshToken } = await api<Session & { user: User }>(
        '/auth/signin',
        {
          method: 'POST',
          body: { email: address, password },
          auth: false,
        },
      );
      haptics.success();
      await signIn({ accessToken, refreshToken });
    },
    onError: () => haptics.warning(),
  });

  const submit = () => {
    setTried(true);
    if (!badEmail && !badPassword && !send.isPending) send.mutate();
  };

  return (
    <Screen
      leading="back"
      footer={
        <View style={{ gap: spacing.lg }}>
          <Button
            label={copy.button}
            onPress={submit}
            loading={send.isPending}
          />
          <View style={[styles.switch, { gap: spacing.sm }]}>
            <AppText variant="label" color="textMuted">
              {copy.question}
            </AppText>
            <LinkText
              label={copy.otherLabel}
              onPress={() =>
                navigation.replace(copy.other, { email: email.trim() })
              }
            />
          </View>
        </View>
      }
    >
      <PageTitle title={copy.title} body={copy.body} />
      <Input
        label="Email"
        icon={Mail}
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={() => passwordField.current?.focus()}
        submitBehavior="submit"
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        autoFocus={!email}
        returnKeyType="next"
        error={tried ? badEmail : null}
      />
      <PasswordInput
        ref={passwordField}
        kind={isNew ? 'new' : 'current'}
        label="Password"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
        autoFocus={!!email}
        returnKeyType="go"
        helper={isNew ? `At least ${MIN_PASSWORD} characters` : undefined}
        error={tried ? badPassword : null}
      />
      {send.error ? (
        <AppText variant="body" color="danger" accessibilityRole="alert">
          {errorMessage(send.error)}
        </AppText>
      ) : null}
      {isNew ? null : (
        <View style={styles.start}>
          <LinkText
            label="Forgot your password?"
            onPress={() =>
              navigation.navigate('Forgot', { email: email.trim() })
            }
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', justifyContent: 'center' },
  start: { alignItems: 'flex-start' },
});
