import { Platform } from 'react-native';

import { env } from '@/config/env';

import { ImageSearchError } from './errors';
import type { PreparedImage } from './prepare';
import { ImageSearchResponseSchema, type ImageSearchData } from './schema';

/**
 * The backend runs two OpenAI calls (analysis + ranking), each with a 120 s
 * server-side timeout, so the client timeout must be at least as generous.
 */
export const IMAGE_SEARCH_TIMEOUT_MS = 120_000;

/** The `{ uri, name, type }` object React Native's FormData accepts for files. */
interface NativeFile {
  uri: string;
  name: string;
  type: string;
}

export async function uriToBlob(uri: string): Promise<Blob> {
  const response = await fetch(uri);
  return response.blob();
}

/**
 * Builds the multipart body. Native appends the `{ uri, name, type }` file
 * object React Native's FormData accepts; web appends a `Blob`. No totals or
 * extra fields.
 */
export async function buildUploadBody(
  prepared: PreparedImage,
  platform: 'native' | 'web',
  fieldName: 'image' | 'file' = 'image',
): Promise<FormData> {
  const formData = new FormData();
  if (platform === 'web') {
    const blob = await uriToBlob(prepared.uri);
    formData.append(fieldName, blob, prepared.name);
  } else {
    const file: NativeFile = {
      uri: prepared.uri,
      name: prepared.name,
      type: prepared.type,
    };
    formData.append(fieldName, file as unknown as Blob);
  }
  return formData;
}

function readErrorCode(json: unknown): string | undefined {
  if (json && typeof json === 'object') {
    const error = (json as { error?: unknown }).error;
    if (error && typeof error === 'object') {
      const code = (error as { code?: unknown }).code;
      if (typeof code === 'string') return code;
    }
  }
  return undefined;
}

/**
 * Uploads the prepared JPEG to `POST /products/image-search`. Native sends a
 * multipart `{ uri, name, type }` file; web sends a `Blob`. No totals or extra
 * fields. Throws a typed `ImageSearchError` for network/server/no-results and
 * re-throws the abort error so the caller can treat cancellation separately.
 */
export async function uploadImage(
  prepared: PreparedImage,
  signal?: AbortSignal,
): Promise<ImageSearchData> {
  const formData = await buildUploadBody(
    prepared,
    Platform.OS === 'web' ? 'web' : 'native',
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), IMAGE_SEARCH_TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener('abort', onExternalAbort);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${env.apiBaseUrl}/products/image-search`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData,
      signal: controller.signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error; // caller cancelled
    if (controller.signal.aborted) {
      throw new ImageSearchError(
        'network',
        `Image search timed out after ${IMAGE_SEARCH_TIMEOUT_MS}ms.`,
      );
    }
    throw new ImageSearchError('network');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }

  if (response.status === 422) {
    if (readErrorCode(json) === 'NO_FASHION_ITEM') {
      throw new ImageSearchError('no-results');
    }
    throw new ImageSearchError('server');
  }

  if (!response.ok) {
    throw new ImageSearchError('server');
  }

  const parsed = ImageSearchResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new ImageSearchError('server');
  }
  if (!parsed.data.success) {
    throw new ImageSearchError('server');
  }
  if (parsed.data.products.length === 0) {
    throw new ImageSearchError('no-results');
  }

  return parsed.data;
}
