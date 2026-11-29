import { manipulateAsync } from 'expo-image-manipulator';

import { isImageSearchError } from '../errors';
import {
  MAX_ORIGINAL_BYTES,
  PREPARED_NAME,
  PREPARED_TYPE,
  prepareImage,
} from '../prepare';

jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(),
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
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

async function kindOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return 'ok';
  } catch (error) {
    return isImageSearchError(error)
      ? error.kind
      : (error as Error).message;
  }
}

describe('prepareImage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockManipulate.mockResolvedValue({
      uri: 'file:///tmp/out.jpg',
      width: 1024,
      height: 768,
    } as Awaited<ReturnType<typeof manipulateAsync>>);
  });

  it('rejects a non-image mime type before processing', async () => {
    expect(await kindOf(prepareImage(picked({ mimeType: 'application/pdf' })))).toBe(
      'unsupported-type',
    );
    expect(mockManipulate).not.toHaveBeenCalled();
  });

  it('rejects originals over 15 MB before processing', async () => {
    expect(
      await kindOf(
        prepareImage(picked({ fileSize: MAX_ORIGINAL_BYTES + 1 })),
      ),
    ).toBe('too-large');
    expect(mockManipulate).not.toHaveBeenCalled();
  });

  it('resizes the longest side to 1024 and compresses to JPEG', async () => {
    const result = await prepareImage(picked());

    expect(mockManipulate).toHaveBeenCalledWith(
      'file:///tmp/pick.jpg',
      [{ resize: { width: 1024 } }],
      { compress: 0.7, format: 'jpeg' },
    );
    expect(result).toEqual({
      uri: 'file:///tmp/out.jpg',
      name: PREPARED_NAME,
      type: PREPARED_TYPE,
      width: 1024,
      height: 768,
      sizeBytes: 12345,
    });
  });

  it('resizes by height for a portrait image', async () => {
    await prepareImage(picked({ width: 1000, height: 2000 }));

    expect(mockManipulate).toHaveBeenCalledWith(
      'file:///tmp/pick.jpg',
      [{ resize: { height: 1024 } }],
      expect.anything(),
    );
  });

  it('returns an output size below the original cap', async () => {
    const result = await prepareImage(picked());
    expect(result.sizeBytes).toBeLessThan(MAX_ORIGINAL_BYTES);
  });

  it('maps an unexpected error through without a typed kind', async () => {
    mockManipulate.mockRejectedValue(new Error('boom'));
    expect(await kindOf(prepareImage(picked()))).toBe('boom');
  });
});
