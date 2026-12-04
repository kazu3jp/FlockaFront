import { AppText, GlassTextField, type GlassTextFieldProps } from '@/components/glass';
import { spacing } from '@/constants/theme';
import { useRef, useState, type Ref } from 'react';
import { View, type TextInput } from 'react-native';

/** 認証の入力欄。欄の下に、その欄の問題と次にすることを日本語で出す */
export function AuthField({
  inputRef,
  error,
  ...props
}: GlassTextFieldProps & { inputRef?: Ref<TextInput>; error?: string }) {
  // React 19 では ref は通常の props として TextInput まで渡る。
  const fieldProps = { ...props, ref: inputRef };
  return (
    <View style={{ gap: spacing.xs }}>
      <GlassTextField {...fieldProps} />
      {error && <AuthError message={error} />}
    </View>
  );
}

export function AuthError({ message }: { message: string }) {
  return (
    <AppText variant="caption" tone="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">
      {message}
    </AppText>
  );
}

/** ボタンとキーボードの両方から押されても、送信を 1 回にする */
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
