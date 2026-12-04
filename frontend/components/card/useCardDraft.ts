import { useAuth } from '@/contexts/AuthContext';
import type { CardLink } from '@/utils/api';
import * as FileSystem from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';

type Draft = {
  imageUri: string | null;
  name: string;
  bio: string;
  links: CardLink[];
  title: string;
  url: string;
};

const empty: Draft = { imageUri: null, name: '', bio: '', links: [], title: '', url: '' };
const saves = new Map<string, Promise<void>>();

type Snapshot = { version: number; draft: Draft };

async function persistWebPhoto(uri: string) {
  if (!uri.startsWith('blob:')) return uri;
  const blob = await (await fetch(uri)).blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

function enqueue(key: string, action: () => Promise<void>) {
  const next = (saves.get(key) ?? Promise.resolve()).catch(() => {}).then(action);
  saves.set(key, next);
  const release = () => { if (saves.get(key) === next) saves.delete(key); };
  void next.then(release, release);
  return next;
}

export function useCardDraft() {
  const { user } = useAuth();
  const key = user ? 'card-draft-' + encodeURIComponent(String(user.id)) : null;
  const directory = FileSystem.documentDirectory ?? '';
  const path = `${directory}${key}.json`;
  const web = Platform.OS === 'web';
  const current = useRef<Snapshot>({ version: 0, draft: empty });
  const [entry, setEntry] = useState<{ key: string; draft: Draft } | null>(null);
  const draft = entry && entry.key === key ? entry.draft : empty;
  const ready = Boolean(key && entry?.key === key);

  useEffect(() => {
    if (!key) return;
    let active = true;
    void enqueue(key, async () => {
      const read = async (source: string) => {
        const raw = web ? localStorage.getItem(source) : (await FileSystem.getInfoAsync(source)).exists
          ? await FileSystem.readAsStringAsync(source) : null;
        return raw ? JSON.parse(raw) as Snapshot : null;
      };
      const copies = await Promise.allSettled(web ? [read(key)] : [read(path), read(path + '.bak')]);
      const latest = copies.flatMap((copy) => copy.status === 'fulfilled' && copy.value ? [copy.value] : [])
        .sort((a, b) => b.version - a.version)[0];
      const loaded = { ...empty, ...latest?.draft };
      if (!web && loaded.imageUri && !(await FileSystem.getInfoAsync(loaded.imageUri).catch(() => null))?.exists) {
        loaded.imageUri = null;
      }
      if (active) {
        if (!latest && copies.some((copy) => copy.status === 'rejected')) {
          Alert.alert('下書きを読み込めませんでした。入力をやり直してください。');
        }
        current.current = { version: latest?.version ?? 0, draft: loaded };
        setEntry({ key, draft: loaded });
      }
    });
    return () => { active = false; };
  }, [key, path, web]);

  const update = (patch: Partial<Draft>, photo?: string) => {
    if (!key || !ready) return Promise.resolve();
    const next = { ...current.current.draft, ...patch };
    const previousPhoto = current.current.draft.imageUri;
    const snapshot = { version: current.current.version + 1, draft: next };
    if (!photo) {
      current.current = snapshot;
      setEntry({ key, draft: next });
    }
    return enqueue(key, async () => {
      if (photo && !web) {
        const target = `${directory}${key}-${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: photo, to: target });
        next.imageUri = target;
      } else if (photo) {
        next.imageUri = await persistWebPhoto(photo);
      }
      if (web) localStorage.setItem(key, JSON.stringify(snapshot));
      else {
        // 書き込み中にアプリが終了しても、前回の下書きから復元できる。
        const target = snapshot.version % 2 === 0 ? path : path + '.bak';
        await FileSystem.writeAsStringAsync(target, JSON.stringify(snapshot));
      }
      if (photo) {
        current.current = snapshot;
        setEntry({ key, draft: next });
      }
      if (!web && photo && previousPhoto && previousPhoto !== next.imageUri) {
        await FileSystem.deleteAsync(previousPhoto, { idempotent: true }).catch(() => {});
      }
    }).catch(() => {
      Alert.alert('下書きを保存できませんでした。端末の空き容量を確認してください。');
    });
  };

  const clear = async () => {
    if (!key) return;
    await enqueue(key, async () => {
      if (web) localStorage.removeItem(key);
      else {
        await FileSystem.deleteAsync(path, { idempotent: true });
        await FileSystem.deleteAsync(path + '.bak', { idempotent: true });
        if (draft.imageUri) await FileSystem.deleteAsync(draft.imageUri, { idempotent: true });
      }
    });
  };

  return { draft, ready, update, clear };
}
