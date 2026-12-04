import { AppText, GlassSurface, GlassTextField, Icon, SecondaryButton, type GlassTextFieldProps } from '@/components/glass';
import { colors, radii, spacing } from '@/constants/theme';
import type { CardLink } from '@/utils/api';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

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

/** リンクの入力の状態（並べたリンクと、追加しかけのリンク名・URL） */
export function useLinkEditor() {
  const [links, setLinks] = useState<CardLink[]>([]);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [open, setOpen] = useState(false);
  const isFull = links.length >= MAX_CARD_LINKS;
  const hasDraft = Boolean(title.trim() || url.trim());
  const canAdd = Boolean(title.trim() && url.trim());

  /** 入力中のリンクを読む。足りなければ知らせて null */
  const readDraft = (): CardLink | null => {
    const finalUrl = withUrlScheme(url.trim());
    if (!canAdd || !hasUrlBody(finalUrl)) {
      Alert.alert('リンクを確認してください', 'リンク名と有効なURLを入力してください。');
      return null;
    }
    return { title: title.trim(), url: finalUrl };
  };

  const add = () => {
    const link = readDraft();
    if (!link || isFull) return;
    setLinks([...links, link]);
    setTitle('');
    setUrl('');
    setOpen(false);
  };

  /** 並べたリンクを入力欄に戻して直せるようにする */
  const edit = (index: number) => {
    const link = links[index];
    if (!link || hasDraft) return;
    setLinks(removeLinkAt(links, index));
    setTitle(link.title);
    setUrl(link.url);
    setOpen(true);
  };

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
    links, setLinks, title, setTitle, url, setUrl, open, setOpen,
    isFull, hasDraft, canAdd, add, edit, collect,
    remove: (index: number) => setLinks(removeLinkAt(links, index)),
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
  const { links, title, setTitle, url, setUrl, open, setOpen, isFull, canAdd, add, edit, remove } = editor;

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
          <GlassSurface key={`${index}-${link.url}`} radius={radii.pill} tone="soft" intensity={0} style={styles.pill}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${link.title}を直す`}
              accessibilityHint={link.url}
              disabled={disabled}
              onPress={() => edit(index)}
              style={({ pressed }) => [styles.pillLabel, pressed && styles.pressed]}>
              <Icon name="link" size={14} strokeWidth={2} />
              <AppText variant="captionBold" numberOfLines={1} style={styles.pillText}>{link.title}</AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${link.title}を外す`}
              disabled={disabled}
              hitSlop={6}
              onPress={() => remove(index)}
              style={({ pressed }) => [styles.pillRemove, pressed && styles.pressed]}>
              <Icon name="close" size={14} color={colors.secondaryText} strokeWidth={2} />
            </Pressable>
          </GlassSurface>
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
          />
          <GlassTextField
            label="URL"
            value={url}
            onChangeText={(text) => setUrl(normalizeLinkInput(text))}
            placeholder="https://"
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!disabled}
          />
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
  pillLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, height: '100%', paddingLeft: 14, flexShrink: 1 },
  pillText: { flexShrink: 1 },
  pillRemove: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center', marginRight: 4 },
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
