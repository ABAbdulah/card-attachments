import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ComponentRef } from 'react';
import { View, type TextInput } from 'react-native';
import { api, errorMessage } from '../../api/client';
import { keys } from '../../api/queries';
import type { Session } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { PasswordInput } from '../../components/PasswordInput';
import { Sheet } from '../../components/Sheet';
import { useSession } from '../../store/session';
import { toastDone } from '../../store/ui';
import { useTheme } from '../../theme';
import { MIN_PASSWORD, newPasswordError } from '../auth/validation';

type Props = { visible: boolean; hasPassword: boolean; onClose: () => void };

/** Changes the password, or sets the first one for an account made with an emailed code. */
export function PasswordSheet({ visible, hasPassword, onClose }: Props) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={hasPassword ? 'Change password' : 'Set a password'}
    >
      <Form hasPassword={hasPassword} onDone={onClose} />
    </Sheet>
  );
}

// Its own component, so a closed sheet forgets what was typed.
function Form({
  hasPassword,
  onDone,
}: {
  hasPassword: boolean;
  onDone: () => void;
}) {
  const { spacing } = useTheme();
  const qc = useQueryClient();
  const updateSession = useSession(s => s.update);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [tried, setTried] = useState(false);
  const newField = useRef<ComponentRef<typeof TextInput>>(null);

  const missing = hasPassword && !current;
  const badNext = newPasswordError(next);

  const save = useMutation({
    mutationFn: () =>
      api<Session>('/me/password', {
        method: 'POST',
        body: {
          newPassword: next,
          ...(hasPassword ? { currentPassword: current } : {}),
        },
      }),
    onSuccess: async session => {
      await updateSession(session);
      qc.invalidateQueries({ queryKey: keys.me });
      onDone();
      toastDone(hasPassword ? 'Password changed' : 'Password set');
    },
  });

  const submit = () => {
    setTried(true);
    if (!missing && !badNext && !save.isPending) save.mutate();
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <AppText variant="body" color="textMuted">
        Other phones are signed out. This one stays signed in.
      </AppText>
      {hasPassword ? (
        <PasswordInput
          kind="current"
          label="Current password"
          value={current}
          onChangeText={setCurrent}
          onSubmitEditing={() => newField.current?.focus()}
          submitBehavior="submit"
          returnKeyType="next"
          error={tried && missing ? 'Enter your current password.' : null}
        />
      ) : null}
      <PasswordInput
        ref={newField}
        kind="new"
        label="New password"
        value={next}
        onChangeText={setNext}
        onSubmitEditing={submit}
        returnKeyType="go"
        helper={`At least ${MIN_PASSWORD} characters`}
        error={
          save.error ? errorMessage(save.error) : tried ? badNext : null
        }
      />
      <Button label="Save password" onPress={submit} loading={save.isPending} />
    </View>
  );
}
