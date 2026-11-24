import { act, renderHook, waitFor } from '@/test-utils/render';

import { deleteTempFile } from '../file';
import { ImageSearchError } from '../errors';
import { resetLock } from '../lock';
import { pickImage } from '../picker';
import { prepareImage } from '../prepare';
import { uploadImage } from '../upload';
import { useImageSearch } from '../use-image-search';

jest.mock('../picker', () => ({ pickImage: jest.fn() }));
jest.mock('../prepare', () => ({ prepareImage: jest.fn() }));
jest.mock('../upload', () => ({ uploadImage: jest.fn() }));
jest.mock('../file', () => ({ deleteTempFile: jest.fn() }));

const mockPick = pickImage as jest.Mock;
const mockPrepare = prepareImage as jest.Mock;
const mockUpload = uploadImage as jest.Mock;
const mockDelete = deleteTempFile as jest.Mock;

const prepared = {
  uri: 'file:///tmp/search.jpg',
  name: 'search.jpg',
  type: 'image/jpeg',
  width: 1024,
  height: 768,
  sizeBytes: 12345,
};

describe('useImageSearch', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetLock();
    mockPick.mockResolvedValue({
      status: 'picked',
      image: {
        uri: 'file:///tmp/pick.jpg',
        width: 2000,
        height: 1500,
        mimeType: 'image/jpeg',
        fileSize: 1_000_000,
      },
    });
    mockPrepare.mockResolvedValue(prepared);
  });

  it('aborts the upload on Cancel and deletes the temp file', async () => {
    let capturedSignal: AbortSignal | undefined;
    mockUpload.mockImplementation(
      (_prepared: unknown, signal: AbortSignal) =>
        new Promise((_resolve, reject) => {
          capturedSignal = signal;
          signal.addEventListener('abort', () =>
            reject(new Error('aborted')),
          );
        }),
    );

    const { result } = await renderHook(() => useImageSearch());
    await act(async () => {
      result.current?.pick('library');
    });
    await waitFor(() => expect(result.current?.status).toBe('uploading'));

    await act(async () => {
      result.current?.cancel();
    });

    await waitFor(() => expect(result.current?.status).toBe('idle'));
    expect(capturedSignal?.aborted).toBe(true);
    expect(mockDelete).toHaveBeenCalledWith('file:///tmp/search.jpg');
  });

  it('aborts on unmount and deletes the temp file', async () => {
    let capturedSignal: AbortSignal | undefined;
    mockUpload.mockImplementation(
      (_prepared: unknown, signal: AbortSignal) =>
        new Promise((_resolve, reject) => {
          capturedSignal = signal;
          signal.addEventListener('abort', () =>
            reject(new Error('aborted')),
          );
        }),
    );

    const { result, unmount } = await renderHook(() => useImageSearch());
    await act(async () => {
      result.current?.pick('library');
    });
    await waitFor(() => expect(result.current?.status).toBe('uploading'));

    await unmount();

    expect(capturedSignal?.aborted).toBe(true);
    expect(mockDelete).toHaveBeenCalledWith('file:///tmp/search.jpg');
  });

  it('retries with the prepared image without re-picking', async () => {
    mockUpload
      .mockRejectedValueOnce(new ImageSearchError('server'))
      .mockResolvedValueOnce({ products: [] });

    const { result } = await renderHook(() => useImageSearch());
    await act(async () => {
      result.current?.pick('library');
    });
    await waitFor(() => expect(result.current?.status).toBe('error'));

    await act(async () => {
      result.current?.retry();
    });
    await waitFor(() => expect(mockUpload).toHaveBeenCalledTimes(2));

    expect(mockPick).toHaveBeenCalledTimes(1);
  });

  it('never reaches the logger with the uri, name or bytes', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockUpload.mockResolvedValue({ products: [] });

    const { result } = await renderHook(() => useImageSearch());
    await act(async () => {
      result.current?.pick('library');
    });
    await waitFor(() => expect(result.current?.status).toBe('success'));

    const logged = [...warn.mock.calls, ...error.mock.calls]
      .flat()
      .map(String)
      .join(' ');
    expect(logged).not.toContain('file:///tmp/search.jpg');
    expect(logged).not.toContain('search.jpg');
    expect(logged).not.toContain('12345');

    warn.mockRestore();
    error.mockRestore();
  });
});
