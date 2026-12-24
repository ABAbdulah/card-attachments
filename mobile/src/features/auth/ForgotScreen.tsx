import { useMutation } from '@tanstack/react-query';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';
import { api, errorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { PageTitle, Screen } from '../../components/Screen';
import type { AuthScreenProps } from '../../navigation/types';
import { emailError } from './validation';

export function ForgotScreen({ route, navigation }: AuthScreenProps<'Forgot'>) {
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [tried, setTried] = useState(false);
  const bad = emailError(email);

  const request = useMutation({
    mutationFn: () =>
      api<{ sent: true; devCode?: string }>('/auth/password/forgot', {
        method: 'POST',
        body: { email: email.trim() },
        auth: false,
      }),
    onSuccess: res =>
      navigation.navigate('Reset', {
        email: email.trim().toLowerCase(),
        devCode: res.devCode,
      }),
  });

  const submit = () => {
    setTried(true);
    if (!bad && !request.isPending) request.mutate();
  };

  return (
    <Screen
      leading="back"
      footer={
        <Button
          label="Send code"
          onPress={submit}
          loading={request.isPending}
        />
      }
    >
      <PageTitle
        title="Reset your password"
        body="We send a 6-digit code to your email. It lets you choose a new password."
      />
      <Input
        label="Email"
        icon={Mail}
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={submit}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        autoFocus
        returnKeyType="send"
        error={
          request.error
            ? errorMessage(request.error)
            : tried
            ? bad
            : null
        }
      />
    </Screen>
  );
}
