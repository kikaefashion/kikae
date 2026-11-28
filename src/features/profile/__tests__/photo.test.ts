import { manipulateAsync } from 'expo-image-manipulator';

import { isImageSearchError } from '@/features/discover/image-search/errors';
import { MAX_ORIGINAL_BYTES } from '@/features/discover/image-search/prepare';

import { PROFILE_PHOTO_LONGEST_SIDE, prepareProfilePhoto } from '../photo';

jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(),
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
}));

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  MediaTypeOptions: { Images: 'images' },
}));

jest.mock('expo-file-system', () => ({
  File: class {
    info() {
      return { exists: true, size: 12345 };
    }
    get exists() {
      return true;
    }
    delete() {}
  },
}));

const mockManipulate = manipulateAsync as jest.MockedFunction<
  typeof manipulateAsync
>;

const picked = (overrides: Record<string, unknown> = {}) => ({
  uri: 'file:///tmp/pick.jpg',
  width: 2000,
  height: 1500,
  mimeType: 'image/jpeg',
  fileSize: 1_000_000,
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockManipulate.mockResolvedValue({
    uri: 'file:///tmp/out.jpg',
    width: 512,
    height: 384,
  } as Awaited<ReturnType<typeof manipulateAsync>>);
});

describe('prepareProfilePhoto', () => {
  it('resizes the longest side to 512 and compresses to JPEG', async () => {
    const result = await prepareProfilePhoto(picked());

    expect(mockManipulate).toHaveBeenCalledWith(
      'file:///tmp/pick.jpg',
      [{ resize: { width: PROFILE_PHOTO_LONGEST_SIDE } }],
      { compress: 0.7, format: 'jpeg' },
    );
    expect(result.width).toBe(512);
    expect(result.name).toBe('avatar.jpg');
  });

  it('rejects a non-image mime type before processing', async () => {
    await expect(
      prepareProfilePhoto(picked({ mimeType: 'application/pdf' })),
    ).rejects.toMatchObject({ kind: 'unsupported-type' });
    expect(mockManipulate).not.toHaveBeenCalled();
  });

  it('rejects originals over 15 MB before processing', async () => {
    await expect(
      prepareProfilePhoto(picked({ fileSize: MAX_ORIGINAL_BYTES + 1 })),
    ).rejects.toMatchObject({ kind: 'too-large' });
    expect(mockManipulate).not.toHaveBeenCalled();
  });

  it('throws the typed image-search error for invalid input', async () => {
    try {
      await prepareProfilePhoto(picked({ mimeType: 'text/plain' }));
    } catch (error) {
      expect(isImageSearchError(error)).toBe(true);
    }
  });
});
