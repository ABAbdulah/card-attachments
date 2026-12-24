import { Eye, EyeOff, Lock } from 'lucide-react-native';
import { useState, type ComponentProps } from 'react';
import { Pressable } from 'react-native';
import { useTheme } from '../theme';
import { Input } from './Input';

type Props = Omit<ComponentProps<typeof Input>, 'icon' | 'right'> & {
  /** Tells the phone's password manager whether to fill in a password or suggest one. */
  kind: 'current' | 'new';
};

/** Password field with a button to show what was typed. */
export function PasswordInput({ kind, ...rest }: Props) {
  const { colors } = useTheme();
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <Input
      icon={Lock}
      secureTextEntry={!shown}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete={kind === 'new' ? 'new-password' : 'current-password'}
      textContentType={kind === 'new' ? 'newPassword' : 'password'}
      maxLength={128}
      right={
        <Pressable
          onPress={() => setShown(s => !s)}
          hitSlop={14}
          accessibilityRole="button"
          accessibilityLabel={shown ? 'Hide password' : 'Show password'}
        >
          <Icon color={colors.textMuted} size={20} />
        </Pressable>
      }
      {...rest}
    />
  );
}
