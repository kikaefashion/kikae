import type { PreparedImage } from '../prepare';
import { buildUploadBody } from '../upload';

const prepared: PreparedImage = {
  uri: 'file:///tmp/search.jpg',
  name: 'search.jpg',
  type: 'image/jpeg',
  width: 1024,
  height: 768,
  sizeBytes: 12345,
};

type Append = { name: string; value: unknown; fileName?: string };

function installFormDataMock(): Append[] {
  const appends: Append[] = [];
  (globalThis as { FormData: unknown }).FormData = class {
    append(name: string, value: unknown, fileName?: string) {
      appends.push({ name, value, fileName });
    }
  } as unknown as typeof FormData;
  return appends;
}

describe('buildUploadBody', () => {
  const realFormData = globalThis.FormData;
  const realFetch = globalThis.fetch;

  afterEach(() => {
    (globalThis as { FormData: unknown }).FormData = realFormData;
    (globalThis as { fetch: unknown }).fetch = realFetch;
  });

  it('sends the native { uri, name, type } file object with no extra fields', async () => {
    const appends = installFormDataMock();

    await buildUploadBody(prepared, 'native');

    expect(appends).toEqual([
      {
        name: 'image',
        value: {
          uri: 'file:///tmp/search.jpg',
          name: 'search.jpg',
          type: 'image/jpeg',
        },
        fileName: undefined,
      },
    ]);
  });

  it('sends a Blob with the file name on web', async () => {
    const appends = installFormDataMock();
    const blob = new Blob(['data'], { type: 'image/jpeg' });
    (globalThis as { fetch: unknown }).fetch = jest
      .fn()
      .mockResolvedValue({ blob: async () => blob });

    await buildUploadBody(prepared, 'web');

    expect(appends).toHaveLength(1);
    expect(appends[0].name).toBe('image');
    expect(appends[0].value).toBe(blob);
    expect(appends[0].fileName).toBe('search.jpg');
  });
});
