import { AppText, Chip, GlassTextField, Icon, SecondaryButton, type GlassTextFieldProps } from '@/components/glass';
import { colors, radii, spacing } from '@/constants/theme';
import type { CardLink } from '@/utils/api';
import { Image } from 'expo-image';
import { useCallback, useRef, useState } from 'react';
import { Alert, StyleSheet, View, type TextInput } from 'react-native';
import { Pressable } from '@/components/glass/Pressable';

import { hasUrlBody, MAX_CARD_LINKS, normalizeLinkInput, removeLinkAt, withUrlScheme } from './cardLinks';

/** 見出しの左に置く、選んだ写真の小さな見本（56×56・角丸 16。モック CreateInfo.dc.html） */
export function PhotoThumb({ uri }: { uri?: string | null }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="選んだ写真" style={styles.thumb}>
      {!!uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" />}
    </View>
  );
}

/**
 * 入力欄（すりガラス・高さ 52・角丸 16）。count を渡すと、ラベルの右に文字数を小さく出す。
 * hint は欄の下に小さく出す補足（主ボタンが押せない理由など）。
 */
export function FormField({ count, hint, multiline, style, ...props }: GlassTextFieldProps & {
  count?: { value: number; max: number };
  hint?: string;
}) {
  return (
    <View style={styles.field}>
      <GlassTextField
        {...props}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : undefined}
        style={[multiline && styles.multiline, style]}
      />
      {count && (
        <AppText variant="caption" tone="muted" style={styles.count} accessibilityLabel={`${count.value}文字、最大${count.max}文字`}>
          {count.value} / {count.max}
        </AppText>
      )}
      {!!hint && <AppText variant="caption" tone="muted">{hint}</AppText>}
    </View>
  );
}

type LinkValues = { links: CardLink[]; title: string; url: string };

/**
 * リンクの入力の状態（並べたリンクと、追加しかけのリンク名・URL）。
 * store を渡すと、値はそちら（作成の下書き）に置き、端末に残す。
 */
export function useLinkEditor(store?: { values: LinkValues; update: (patch: Partial<LinkValues>) => void }) {
  const [local, setLocal] = useState<LinkValues>({ links: [], title: '', url: '' });
  const values = store?.values ?? local;
  const set = (patch: Partial<LinkValues>) => {
    if (store) store.update(patch);
    else setLocal((previous) => ({ ...previous, ...patch }));
  };
  const { links, title, url } = values;
  const [opened, setOpen] = useState(false);
  const isFull = links.length >= MAX_CARD_LINKS;
  const hasDraft = Boolean(title.trim() || url.trim());
  // 下書きに追加しかけのリンクが残っていれば、入力欄を開いておく
  const open = opened || hasDraft;
  const validUrl = hasUrlBody(withUrlScheme(url.trim()));
  const canAdd = Boolean(title.trim() && validUrl);
  // 入力しながら、何が足りないかをその場で出す
  const error = url.trim() && !validUrl ? '有効なURLを入力してください'
    : hasDraft && !title.trim() ? 'リンク名を入力してください'
      : hasDraft && !url.trim() ? 'URLを入力してください' : '';

  /** 入力中のリンクを読む。足りなければ知らせて null */
  const readDraft = (): CardLink | null => {
    if (!canAdd) {
      Alert.alert('リンクを確認してください', error || 'リンク名と有効なURLを入力してください。');
      return null;
    }
    return { title: title.trim(), url: withUrlScheme(url.trim()) };
  };

  const add = () => {
    const link = readDraft();
    if (!link || isFull) return;
    set({ links: [...links, link], title: '', url: '' });
    setOpen(false);
  };

  /** 並べたリンクを入力欄に戻して直せるようにする */
  const edit = (index: number) => {
    const link = links[index];
    if (!link || hasDraft) return;
    set({ links: removeLinkAt(links, index), title: link.title, url: link.url });
    setOpen(true);
  };

  const setLinks = useCallback((next: CardLink[]) => {
    if (store) store.update({ links: next });
    else setLocal((previous) => ({ ...previous, links: next }));
    // store は毎回作り直されるので、更新の関数だけを見る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store?.update]);

  /**
   * 次へ進むときのリンク。追加しかけのリンクがあればそれも含める。
   * 追加しかけが不完全なら知らせて null（進まない）。
   */
  const collect = (): CardLink[] | null => {
    if (!hasDraft || isFull) return links;
    const pending = readDraft();
    return pending ? [...links, pending] : null;
  };

  return {
    links, setLinks, title, url, open, setOpen,
    setTitle: (value: string) => set({ title: value }),
    setUrl: (value: string) => set({ url: value }),
    // 欄を離れたら https:// を補う
    completeUrl: () => { if (validUrl) set({ url: withUrlScheme(url.trim()) }); },
    isFull, hasDraft, canAdd, error, add, edit, collect,
    remove: (index: number) => set({ links: removeLinkAt(links, index) }),
  };
}

export type LinkEditorState = ReturnType<typeof useLinkEditor>;

/**
 * リンクの欄。リンクはピルで並べ（押すと直せる、× で外す）、「＋ 追加」は点線のピル。
 * 追加を押すと、その下にリンク名と URL の入力欄が開く。
 */
export function LinkEditor({ editor, disabled = false, showLabel = true }: {
  editor: LinkEditorState;
  disabled?: boolean;
  /** 「リンク」のラベルと件数を出すか（見出しが「リンク」の画面では出さない） */
  showLabel?: boolean;
}) {
  const { links, title, setTitle, url, setUrl, completeUrl, open, setOpen, isFull, canAdd, error, add, edit, remove } = editor;
  const urlInput = useRef<TextInput>(null);

  return (
    <View style={styles.field}>
      {showLabel && (
        <View style={styles.labelRow}>
          <AppText variant="caption">リンク</AppText>
          <AppText variant="caption" tone="muted">{links.length} / {MAX_CARD_LINKS}</AppText>
        </View>
      )}
      <View style={styles.pills} accessibilityRole="list">
        {links.map((link, index) => (
          <Chip
            key={`${index}-${link.url}`}
            size="lg"
            icon="link"
            label={link.title}
            accessibilityLabel={`${link.title}を直す`}
            accessibilityHint={link.url}
            disabled={disabled}
            onPress={() => edit(index)}
            onRemove={() => remove(index)}
          />
        ))}
        {!isFull && !open && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="リンクを追加"
            disabled={disabled}
            onPress={() => setOpen(true)}
            style={({ pressed }) => [styles.pill, styles.addPill, (pressed || disabled) && styles.pressed]}>
            <Icon name="plus" size={14} strokeWidth={2} />
            <AppText variant="captionBold">追加</AppText>
          </Pressable>
        )}
      </View>
      {!isFull && open && (
        <View style={styles.draft}>
          <GlassTextField
            label="リンク名"
            value={title}
            onChangeText={setTitle}
            placeholder="Instagram"
            editable={!disabled}
            autoFocus
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => urlInput.current?.focus()}
          />
          <GlassTextField
            label="URL"
            value={url}
            {...{ ref: urlInput }}
            onChangeText={(text) => setUrl(normalizeLinkInput(text))}
            onBlur={completeUrl}
            returnKeyType="done"
            placeholder="https://"
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!disabled}
          />
          {!!error && <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">{error}</AppText>}
          <SecondaryButton label="このリンクを追加" icon="plus" disabled={!canAdd || disabled} onPress={add} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radii.field,
    overflow: 'hidden',
    backgroundColor: colors.mist,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  field: { gap: spacing.xs },
  multiline: { minHeight: 104, paddingTop: 14, paddingBottom: 14 },
  count: { position: 'absolute', top: 0, right: 0 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: { height: 40, borderRadius: radii.pill, flexDirection: 'row', alignItems: 'center', maxWidth: '100%' },
  addPill: {
    paddingHorizontal: 14,
    gap: 6,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.inactive,
  },
  draft: { gap: spacing.sm, marginTop: spacing.xs },
  pressed: { opacity: 0.55 },
});
