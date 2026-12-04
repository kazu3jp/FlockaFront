import { GlassTextField, type GlassTextFieldProps } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { useRef, useState, type Ref } from 'react';
import { Text, TextInput } from 'react-native';

export function AuthField({
  inputRef,
  error,
  ...props
}: GlassTextFieldProps & { inputRef?: Ref<TextInput>; error?: string }) {
  // React 19 では ref は通常の props として TextInput まで渡る。
  const fieldProps = { ...props, ref: inputRef };
  return (
    <>
      <GlassTextField {...fieldProps} />
      {error && <AuthError message={error} />}
    </>
  );
}

export function AuthError({ message }: { message: string }) {
  return (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.text, fontFamily: fonts.regular }}>
      {message}
    </Text>
  );
}

export function useAuthSubmission() {
  const pending = useRef(false);
  const [loading, setLoading] = useState(false);

  async function submit(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setLoading(true);
    try {
      await action();
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  return { loading, submit };
}

export function authError(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  if (/network|failed to fetch|load failed|timeout|timed out/.test(message)) {
    return '通信できませんでした。接続を確認して再試行してください。';
  }
  if (/too many requests|rate limit|429/.test(message)) {
    return '操作が集中しています。しばらく待ってから再試行してください。';
  }
  return fallback;
}
