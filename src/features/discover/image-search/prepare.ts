import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import { readFileSize } from './file';
import { ImageSearchError } from './errors';
import type { PickedImage } from './picker';

export const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024;
export const TARGET_LONGEST_SIDE = 1024;
export const TARGET_QUALITY = 0.7;
export const PREPARED_NAME = 'search.jpg';
export const PREPARED_TYPE = 'image/jpeg';

export interface PreparedImage {
  uri: string;
  name: string;
  type: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface PrepareOptions {
  /** Longest-side target; defaults to 1024 (image search). */
  targetLongestSide?: number;
  /** Output filename; defaults to `search.jpg`. */
  name?: string;
  /** Output MIME type; defaults to `image/jpeg`. */
  type?: string;
}

const IMAGE_TYPE_RE = /^image\//i;

/**
 * Validates the picked image (non-image and >15 MB originals are rejected
 * before processing) and resizes + compresses it on-device to JPEG: longest
 * side ≈1024 px (or `options.targetLongestSide`), quality ≈0.7 (which also
 * converts HEIC). Returns the prepared uri, name, type, size and dimensions.
 */
export async function prepareImage(
  image: PickedImage,
  options?: PrepareOptions,
): Promise<PreparedImage> {
  if (image.mimeType && !IMAGE_TYPE_RE.test(image.mimeType)) {
    throw new ImageSearchError('unsupported-type');
  }
  if (
    image.fileSize !== undefined &&
    image.fileSize > MAX_ORIGINAL_BYTES
  ) {
    throw new ImageSearchError('too-large');
  }

  const targetLongestSide = options?.targetLongestSide ?? TARGET_LONGEST_SIDE;
  const resize =
    image.width >= image.height
      ? { width: targetLongestSide }
      : { height: targetLongestSide };

  const result = await manipulateAsync(
    image.uri,
    [{ resize }],
    { compress: TARGET_QUALITY, format: SaveFormat.JPEG },
  );

  const sizeBytes = await readFileSize(result.uri);

  return {
    uri: result.uri,
    name: options?.name ?? PREPARED_NAME,
    type: options?.type ?? PREPARED_TYPE,
    width: result.width,
    height: result.height,
    sizeBytes,
  };
}
