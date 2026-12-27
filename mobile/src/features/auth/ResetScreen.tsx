import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type ComponentRef } from 'react';
import { type TextInput, View } from 'react-native';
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
import { CODE_LENGTH, CodeBoxes, ResendCode } from './EmailCode';
import { MIN_PASSWORD, newPasswordError } from './validation';

/** The emailed code and the new password on one screen. Saving signs the user in. */
export function ResetScreen({ route, navigation }: AuthScreenProps<'Reset'>) {
  const { email, devCode } = route.params;
  const { spacing } = useTheme();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  const signIn = useSession(s => s.signIn);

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

  const onChange = (next: string) => {
    setCode(next);
    if (next.length === CODE_LENGTH && next !== code) {
      passwordField.current?.focus();
    }
  };

  const badCode = code.length < CODE_LENGTH;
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
      <CodeBoxes
        ref={input}
        value={code}
        onChange={onChange}
        busy={save.isPending}
        error={codeError}
      />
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
      <ResendCode
        path="/auth/password/forgot"
        email={email}
        devCode={devCode}
        onSent={() => {
          setCode('');
          save.reset();
          input.current?.focus();
        }}
        onFill={onChange}
      />
    </Screen>
  );
}
