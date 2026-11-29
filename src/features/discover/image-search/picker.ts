import * as ImagePicker from 'expo-image-picker';

import { ImageSearchError } from './errors';

export type PickSource = 'camera' | 'library';

/** The subset of an `ImagePickerAsset` the rest of the flow needs. */
export interface PickedImage {
  uri: string;
  width: number;
  height: number;
  mimeType?: string;
  fileSize?: number;
  fileName?: string | null;
}

export type PickImageResult =
  | { status: 'picked'; image: PickedImage }
  | { status: 'cancelled' }
  | { status: 'error'; error: ImageSearchError };

/**
 * Requests permission for the given source and opens the system picker.
 * Permission is requested only when the matching option is tapped; a `limited`
 * iOS media-library grant still opens the library. Cancel is a distinct
 * outcome, not an error.
 */
export async function pickImage(source: PickSource): Promise<PickImageResult> {
  let allowed: boolean;
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    allowed = permission.granted;
  } else {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    // `granted` is true for full and iOS limited access; also treat an explicit
    // `limited` accessPrivileges as allowed so the library still opens.
    allowed = permission.granted || permission.accessPrivileges === 'limited';
  }

  if (!allowed) {
    return { status: 'error', error: new ImageSearchError('permission-denied') };
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1, // keep full quality — prepare() resizes/compresses next.
  };

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled || !result.assets?.length) {
    return { status: 'cancelled' };
  }

  const asset = result.assets[0];
  return {
    status: 'picked',
    image: {
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
      mimeType: asset.mimeType,
      fileSize: asset.fileSize,
      fileName: asset.fileName,
    },
  };
}
