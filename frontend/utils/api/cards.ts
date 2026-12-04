import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { ensureSuccess, unwrap, type HttpClient } from './client';
import { tokenManager } from './token';
import type { ApiResponse, Card, CardInput, UploadImageResult } from './types';

const UPLOAD_TIMEOUT_MS = 30000;
const CARD_IMAGE_PATH = '/cards/image/';

async function uploadNativeImage(
  url: string,
  imageUri: string,
  headers: Record<string, string>,
  onProgress?: (percentage: number) => void
) {
  const task = FileSystem.createUploadTask(url, imageUri, {
    headers,
    httpMethod: 'POST',
    uploadType: FileSystem.FileSystemUploadType.MULTIPART,
    fieldName: 'file',
    mimeType: 'image/jpeg',
  }, ({ totalBytesSent, totalBytesExpectedToSend }) => {
    if (totalBytesExpectedToSend > 0) {
      onProgress?.(Math.min(100, Math.floor(totalBytesSent / totalBytesExpectedToSend * 100)));
    }
  });

  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const response = await Promise.race([
      task.uploadAsync(),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
          void task.cancelAsync().catch(() => {});
          reject(new Error('送信がタイムアウトしました'));
        }, UPLOAD_TIMEOUT_MS);
      }),
    ]);
    if (!response) throw new Error('送信が中断されました');
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

export function createCardsApi(http: HttpClient) {
  const getCardImageUrl = (imageKey: string): string =>
    `${http.baseUrl}${CARD_IMAGE_PATH}${imageKey}`;

  /** /cards/upload へ multipart で画像を送信する */
  const uploadImageDirect = async (
    imageUri: string,
    onProgress?: (percentage: number) => void
  ): Promise<UploadImageResult> => {
    const token = await tokenManager.get();
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    const url = `${http.baseUrl}/cards/upload`;
    const response = Platform.OS === 'web'
      ? await uploadWebImage(url, imageUri, headers, onProgress)
      : await uploadNativeImage(url, imageUri, headers, onProgress);

    const result: ApiResponse<{ fileKey: string }> = JSON.parse(response.body);
    if (response.status < 200 || response.status >= 300 || !result.success || !result.data) {
      throw new Error(result.error || `Upload failed with status ${response.status}`);
    }

    const fileKey = result.data.fileKey;
    return {
      imageKey: fileKey,
      imageUrl: `${CARD_IMAGE_PATH}${fileKey}`,
    };
  };

  const uploadWebImage = async (
    url: string,
    imageUri: string,
    headers: Record<string, string>,
    onProgress?: (percentage: number) => void
  ) => {
    const photo = await fetch(imageUri);
    const formData = new FormData();
    formData.append('file', await photo.blob(), `card-${Date.now()}.jpg`);
    return new Promise<{ status: number; body: string }>((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open('POST', url);
      request.timeout = UPLOAD_TIMEOUT_MS;
      for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
      if (onProgress) {
        request.upload.addEventListener('progress', ({ loaded, total, lengthComputable }) => {
          if (lengthComputable && total > 0) onProgress(Math.min(100, Math.floor(loaded / total * 100)));
        });
      }
      request.onload = () => resolve({ status: request.status, body: request.responseText });
      request.onerror = () => reject(new TypeError('Network request failed'));
      request.ontimeout = () => reject(new Error('送信がタイムアウトしました'));
      request.onabort = () => reject(new Error('送信が中断されました'));
      request.send(formData);
    });
  };

  return {
    async getMyCards(): Promise<Card[]> {
      const response = await http.request<Card[]>('/cards');
      return unwrap(response, 'Failed to get cards');
    },

    async createCard(cardData: CardInput, idempotencyKey?: string): Promise<Card> {
      const response = await http.request<Card>('/cards', {
        method: 'POST',
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
        body: JSON.stringify(cardData),
      });
      return unwrap(response, 'Failed to create card');
    },

    async updateCard(cardId: string, cardData: CardInput): Promise<Card> {
      const response = await http.request<Card>(`/cards/${cardId}`, {
        method: 'PUT',
        body: JSON.stringify(cardData),
      });
      return unwrap(response, 'Failed to update card');
    },

    async deleteCard(cardId: string): Promise<void> {
      const response = await http.request(`/cards/${cardId}`, { method: 'DELETE' });
      ensureSuccess(response, 'Failed to delete card');
    },

    async uploadImage(imageUri: string, onProgress?: (percentage: number) => void): Promise<UploadImageResult> {
      try {
        return await uploadImageDirect(imageUri, onProgress);
      } catch (error) {
        console.error('Image upload error:', error);

        if (error instanceof TypeError && error.message.includes('Network request failed')) {
          throw new Error('ネットワーク接続に問題があります。インターネット接続を確認してください。');
        } else if (error instanceof Error) {
          throw new Error(`画像アップロードエラー: ${error.message}`);
        } else {
          throw new Error('画像のアップロードに失敗しました');
        }
      }
    },

    getCardImageUrl,

    /** 相対パス・絶対URL・画像キーのいずれかから表示用の画像URLを解決する */
    resolveCardImageUrl(imageUrl?: string | null, imageKey?: string | null): string | undefined {
      if (imageUrl?.startsWith(CARD_IMAGE_PATH)) return `${http.baseUrl}${imageUrl}`;
      if (imageUrl && /^https?:\/\//i.test(imageUrl)) return imageUrl;
      return imageKey ? getCardImageUrl(imageKey) : undefined;
    },
  };
}

export type CardsApi = ReturnType<typeof createCardsApi>;
