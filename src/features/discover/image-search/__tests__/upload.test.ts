import { http, HttpResponse } from 'msw';

import { API_URL } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';

import type { PreparedImage } from '../prepare';
import { uploadImage } from '../upload';

const prepared: PreparedImage = {
  uri: 'file:///tmp/search.jpg',
  name: 'search.jpg',
  type: 'image/jpeg',
  width: 1024,
  height: 768,
  sizeBytes: 12345,
};

const product = {
  id: 243,
  name: 'Hoodie',
  price: 20000,
  old_price: null,
  units: 5,
  thrift: false,
  media: [{ url: 'profile-pic/x.webp' }],
};

describe('uploadImage', () => {
  it('returns validated products on success', async () => {
    server.use(
      http.post(`${API_URL}/products/image-search`, () =>
        HttpResponse.json({ success: true, products: [product], message: 'ok' }),
      ),
    );
    const data = await uploadImage(prepared);
    expect(data.products).toHaveLength(1);
    expect(data.products[0].name).toBe('Hoodie');
  });

  it('throws no-results for an empty product list', async () => {
    server.use(
      http.post(`${API_URL}/products/image-search`, () =>
        HttpResponse.json({ success: true, products: [] }),
      ),
    );
    await expect(uploadImage(prepared)).rejects.toMatchObject({
      kind: 'no-results',
    });
  });

  it('throws no-results for the NO_FASHION_ITEM failure', async () => {
    server.use(
      http.post(`${API_URL}/products/image-search`, () =>
        HttpResponse.json(
          { success: false, error: { code: 'NO_FASHION_ITEM', message: 'x' } },
          { status: 422 },
        ),
      ),
    );
    await expect(uploadImage(prepared)).rejects.toMatchObject({
      kind: 'no-results',
    });
  });

  it('throws server for other 422 failures', async () => {
    server.use(
      http.post(`${API_URL}/products/image-search`, () =>
        HttpResponse.json(
          { success: false, error: { code: 'AI_REQUEST_FAILED', message: 'x' } },
          { status: 422 },
        ),
      ),
    );
    await expect(uploadImage(prepared)).rejects.toMatchObject({ kind: 'server' });
  });

  it('throws server for a 5xx', async () => {
    server.use(
      http.post(`${API_URL}/products/image-search`, () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    await expect(uploadImage(prepared)).rejects.toMatchObject({ kind: 'server' });
  });

  it('throws network for a connection failure', async () => {
    server.use(
      http.post(`${API_URL}/products/image-search`, () =>
        HttpResponse.error(),
      ),
    );
    await expect(uploadImage(prepared)).rejects.toMatchObject({ kind: 'network' });
  });

  it('propagates an abort so the caller can treat it as cancellation', async () => {
    server.use(
      http.post(`${API_URL}/products/image-search`, () => new Promise(() => {})),
    );
    const controller = new AbortController();
    const promise = uploadImage(prepared, controller.signal);
    controller.abort();
    await expect(promise).rejects.toBeDefined();
  });
});
