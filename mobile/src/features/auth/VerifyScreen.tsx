import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type ComponentRef } from 'react';
import { type TextInput, View } from 'react-native';
import { api, ApiError, errorMessage } from '../../api/client';
import type { Session, User } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { LinkText } from '../../components/List';
import { PageTitle, Screen } from '../../components/Screen';
import { haptics } from '../../lib/haptics';
import type { AuthScreenProps } from '../../navigation/types';
import { useSession } from '../../store/session';
import { useTheme } from '../../theme';
import { CODE_LENGTH, CodeBoxes, ResendCode } from './EmailCode';

/** Last step of signing up. The account is made once the emailed code is right. */
export function VerifyScreen({ route, navigation }: AuthScreenProps<'Verify'>) {
  const { email, password, devCode } = route.params;
  const { spacing } = useTheme();
  const [code, setCode] = useState('');
  const [tried, setTried] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const signIn = useSession(s => s.signIn);

  const create = useMutation({
    mutationFn: (typed: string) =>
      api<Session & { user: User }>('/auth/signup', {
        method: 'POST',
        body: { email, password, code: typed },
        auth: false,
      }),
    onSuccess: async ({ accessToken, refreshToken }) => {
      haptics.success();
      await signIn({ accessToken, refreshToken });
    },
    onError: err => {
      haptics.warning();
      // Keep a code the server never judged, such as after a lost connection.
      if (err instanceof ApiError && err.code?.startsWith('CODE_')) setCode('');
      input.current?.focus();
    },
  });

  const onChange = (next: string) => {
    if (create.isPending || next === code) return;
    setCode(next);
    if (next) {
      setTried(false);
      create.reset();
    }
    if (next.length === CODE_LENGTH) create.mutate(next);
  };

  const submit = () => {
    setTried(true);
    if (code.length === CODE_LENGTH && !create.isPending) create.mutate(code);
  };

  return (
    <Screen
      leading="back"
      footer={
        <Button
          label="Create account"
          onPress={submit}
          loading={create.isPending}
        />
      }
    >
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
      <CodeBoxes
        ref={input}
        value={code}
        onChange={onChange}
        busy={create.isPending}
        error={
          create.error
            ? errorMessage(create.error)
            : tried && code.length < CODE_LENGTH
            ? 'Type the 6 digits from the email.'
            : null
        }
      />
      <ResendCode
        path="/auth/signup/code"
        email={email}
        devCode={devCode}
        onSent={() => {
          setCode('');
          setTried(false);
          create.reset();
          input.current?.focus();
        }}
        onFill={onChange}
      />
    </Screen>
  );
}
