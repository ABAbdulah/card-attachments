import { useMutation } from '@tanstack/react-query';
import { useEffect, useState, type ComponentRef, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { api, errorMessage } from '../../api/client';
import { AppText } from '../../components/AppText';
import { LinkText } from '../../components/List';
import { useTheme } from '../../theme';

export const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;

/** Digits only, so a pasted "482 913" also works. */
export const codeDigits = (text: string) =>
  text.replace(/\D/g, '').slice(0, CODE_LENGTH);

/** The six boxes for an emailed code. */
export function CodeBoxes({
  ref,
  value,
  onChange,
  busy,
  error,
}: {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  value: string;
  onChange: (code: string) => void;
  busy?: boolean;
  error?: string | null;
}) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      <View>
        <View
          style={[styles.boxes, { gap: spacing.sm }]}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {Array.from({ length: CODE_LENGTH }, (_, i) => (
            <View
              key={i}
              style={[
                styles.box,
                {
                  borderRadius: radius.md,
                  backgroundColor: colors.surface,
                  borderColor: error
                    ? colors.danger
                    : i === value.length && !busy
                    ? colors.primary
                    : colors.border,
                },
              ]}
            >
              <AppText variant="title" tabular>
                {value[i] ?? ''}
              </AppText>
            </View>
          ))}
        </View>
        {/* The real field lies over the boxes, so holding a finger on them offers Paste.
            Not "caretHidden": Android then never shows that menu. */}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={text => {
            // Not "editable": that would close the keyboard, and a wrong code needs it again.
            if (!busy) onChange(codeDigits(text));
          }}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          autoFocus
          accessibilityLabel="6-digit code"
          style={[
            StyleSheet.absoluteFill,
            styles.field,
            { color: colors.surface },
          ]}
        />
      </View>
      {error ? (
        <AppText variant="caption" color="danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

/** Sends the code again after a wait. On a development server it also shows the code. */
export function ResendCode({
  path,
  email,
  devCode: firstDevCode,
  onSent,
  onFill,
}: {
  path: string;
  email: string;
  devCode?: string;
  onSent: () => void;
  onFill: (code: string) => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [devCode, setDevCode] = useState(firstDevCode);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(w => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const resend = useMutation({
    mutationFn: () =>
      api<{ devCode?: string }>(path, {
        method: 'POST',
        body: { email },
        auth: false,
      }),
    onSuccess: res => {
      setWait(RESEND_SECONDS);
      setDevCode(res.devCode);
      onSent();
    },
  });

  return (
    <>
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
          onPress={() => onFill(devCode)}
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
    </>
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
  // Android draws a transparent text colour as black, and iOS ignores touches below 0.01.
  field: { opacity: 0.02 },
  dev: { borderWidth: 1, borderStyle: 'dashed' },
});
