import { Platform } from 'react-native';

import { env } from '@/config/env';
import { deleteTempFile } from '@/features/discover/image-search/file';
import {
  pickImage,
  type PickSource,
  type PickedImage,
} from '@/features/discover/image-search/picker';
import {
  prepareImage,
  type PreparedImage,
} from '@/features/discover/image-search/prepare';
import { buildUploadBody } from '@/features/discover/image-search/upload';

export const PROFILE_PHOTO_LONGEST_SIDE = 512;
export const PROFILE_PHOTO_NAME = 'avatar.jpg';

/** Resizes + compresses a picked photo on-device to a ~512 px JPEG. */
export async function prepareProfilePhoto(
  image: PickedImage,
): Promise<PreparedImage> {
  return prepareImage(image, {
    targetLongestSide: PROFILE_PHOTO_LONGEST_SIDE,
    name: PROFILE_PHOTO_NAME,
  });
}

/**
 * Uploads the prepared photo to `POST /uploadFile` (multipart field `file`) and
 * returns the stored URL. The old app then sent that URL as `profilePic` via
 * `/adminUpdateUser`.
 */
export async function uploadProfilePhoto(
  prepared: PreparedImage,
): Promise<string> {
  const formData = await buildUploadBody(
    prepared,
    Platform.OS === 'web' ? 'web' : 'native',
    'file',
  );

  const response = await fetch(`${env.apiBaseUrl}/uploadFile`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: formData,
  });

  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error("Couldn't upload photo. Try again.");
  }

  const url =
    json && typeof json === 'object' && 'data' in json
      ? (json as { data?: unknown }).data
      : undefined;
  if (typeof url !== 'string' || url.length === 0) {
    throw new Error("Couldn't upload photo. Try again.");
  }
  return url;
}

export { deleteTempFile, pickImage };
export type { PickSource, PreparedImage };
