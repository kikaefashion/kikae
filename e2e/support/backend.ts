import type { Page } from '@playwright/test';

import {
  areas,
  banners,
  cart,
  categories,
  currentUser,
  freebie,
  home,
  imageSearch,
  logistics,
  logisticStates,
  loginInvalid,
  loginSuccess,
  loginUnverified,
  makeupProducts,
  news,
  newsArticle,
  orders,
  paymentQuote,
  product,
  productGallery,
  runway,
  search,
  store,
} from '../fixtures';
import {
  confirmVerificationCodeSuccess,
  registerSuccess,
  sendCodeSuccess,
  sendVerificationCodeSuccess,
  updatePasswordSuccess,
  verifyCodeSuccess,
} from '../fixtures/auth';

/**
 * These must match the DUMMY EXPO_PUBLIC_* values inlined at build time by
 * `scripts/test-e2e.js` and the CI `e2e-web` job.
 */
export const AUTH_URL = 'https://auth.e2e.test';
export const API_URL = 'https://api.e2e.test';
export const MEDIA_URL = 'https://media.e2e.test';

const DUMMY_ORIGINS = [AUTH_URL, API_URL, MEDIA_URL];

export type LoginMock = 'success' | 'invalid' | 'unverified' | 'offline';

/**
 * Hermetically mocks the backend. Every request to a dummy host is routed;
 * anything not explicitly mocked throws (so an accidental real call fails the
 * test). Requests to the local web server (assets, SSR) fall through.
 */
export async function mockBackend(
  page: Page,
  login: LoginMock = 'success',
): Promise<void> {
  // Mark onboarding as seen so auth tests exercise the post-onboarding path.
  await page.addInitScript(() => {
    window.localStorage.setItem('kikae.onboarding.seen', '1');
  });

  // Registered first → checked last (Playwright checks the newest route first).
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (DUMMY_ORIGINS.includes(url.origin)) {
      throw new Error(
        `Unmocked network request to dummy host: ${route.request().method()} ${url.toString()}`,
      );
    }
    await route.fallback();
  });

  await page.route(`${AUTH_URL}/login`, async (route) => {
    switch (login) {
      case 'success':
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(loginSuccess),
        });
        return;
      case 'invalid':
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(loginInvalid),
        });
        return;
      case 'unverified':
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(loginUnverified),
        });
        return;
      case 'offline':
        await route.abort('connectionfailed');
        return;
    }
  });

  await page.route(`${AUTH_URL}/register`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(registerSuccess),
    });
  });

  await page.route(`${API_URL}/send-verification-code`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(sendVerificationCodeSuccess),
    });
  });

  await page.route(`${API_URL}/confirm-verification-code`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(confirmVerificationCodeSuccess),
    });
  });

  await page.route(`${API_URL}/sendCode`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(sendCodeSuccess),
    });
  });

  await page.route(`${API_URL}/verifyCode`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(verifyCodeSuccess),
    });
  });

  await page.route(`${API_URL}/updatePassword`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(updatePasswordSuccess),
    });
  });

  await page.route(`${API_URL}/currentUser`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(currentUser),
    });
  });

  // Profile & account (F9): edit details, change password, delete account,
  // profile-photo upload.
  await page.route(`${API_URL}/adminUpdateUser`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: true,
        message: 'ok',
        data: { ...currentUser.data, fname: 'Adaeze' },
      }),
    });
  });

  await page.route(`${API_URL}/changePassword`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: true, message: 'Password changed.' }),
    });
  });

  await page.route(`${API_URL}/deleteUserAccount`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: true, message: 'ok' }),
    });
  });

  await page.route(`${API_URL}/uploadFile`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: true,
        message: 'ok',
        data: 'profile-pic/avatar.jpg',
      }),
    });
  });

  await page.route(`${API_URL}/v2/categories`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(categories),
    });
  });

  await page.route(`${API_URL}/searchProducts`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(search),
    });
  });

  await page.route(`${API_URL}/products/image-search`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(imageSearch),
    });
  });

  await page.route(/\/customer\/v2\/home/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(home),
    });
  });

  await page.route(`${API_URL}/banners/all`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(banners),
    });
  });

  await page.route(`${API_URL}/likeProduct`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: true,
        message: 'ok',
        data: { liked: true },
      }),
    });
  });

  // Product detail: id 1 is the known product; id 2 is a freebie; id 3 is a
  // gallery product with five images; anything else is a 404.
  await page.route(/\/getProduct\//, async (route) => {
    const url = new URL(route.request().url());
    const id = url.pathname.split('/').pop();
    if (id === '1') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(product),
      });
      return;
    }
    if (id === '2') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(freebie),
      });
      return;
    }
    if (id === '3') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(productGallery),
      });
      return;
    }
    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Not found' }),
    });
  });

  await page.route(/\/products\/\d+\/views/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: true, message: 'View added', views: 4 }),
    });
  });

  await page.route(`${API_URL}/getCart`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(cart),
    });
  });

  await page.route(`${API_URL}/getUserOrders`, async (route) => {
    const body = JSON.parse(route.request().postData() ?? '{}') as {
      id?: unknown;
    };
    const single = body.id !== undefined;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        single ? { status: true, message: 'ok', data: orders.data[0] } : orders,
      ),
    });
  });

  await page.route(`${API_URL}/addToCart`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        message: 'Successfully added to cart.',
      }),
    });
  });

  await page.route(`${API_URL}/updateCart`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: true,
        message: 'Successfully updated cart item.',
        data: {
          id: 738,
          units: 2,
          size_id: 1,
          color_id: 3,
          isCustom: '0',
          available_id: null,
          product: product.data,
        },
      }),
    });
  });

  await page.route(`${API_URL}/removeFromCart`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: true, message: 'ok' }),
    });
  });

  await page.route(`${API_URL}/uniqueLogisticState`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(logisticStates),
    });
  });

  await page.route(`${API_URL}/uniqueLogisticStateArea`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(areas),
    });
  });

  await page.route(`${API_URL}/stateAreaLogistic`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(logistics),
    });
  });

  await page.route(`${API_URL}/getPayment`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paymentQuote),
    });
  });

  // Storefront: a single store whose product list mixes a product and a makeup
  // service, so the Products / Makeup tab split can be asserted end-to-end.
  await page.route(/\/store\/get\//, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, store: store.store }),
    });
  });

  await page.route(`${API_URL}/getStoreProducts`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: true, message: 'ok', data: store.products }),
    });
  });

  // Makeup tab: the shared products list, filtered client-side to services.
  await page.route(`${API_URL}/getProducts`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(makeupProducts),
    });
  });

  await page.route(`${API_URL}/getFollowers`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: true, message: 'ok', data: store.followers }),
    });
  });

  await page.route(`${API_URL}/getStoreLikes`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: true, message: 'ok', data: store.likes }),
    });
  });

  // Runway ("Boomerang") feed: list, stores cache, like/unlike.
  await page.route(`${API_URL}/getStores`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: true,
        message: 'ok',
        data: [
          {
            id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
            name: 'Dexha Fashion',
            primary_media: null,
            logo: null,
          },
          { id: 'store-2', name: 'Kiki Lagos', primary_media: null, logo: null },
        ],
      }),
    });
  });

  await page.route(`${API_URL}/getBoomerangs`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(runway),
    });
  });

  await page.route(`${API_URL}/runway/like`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: true,
        message: 'Liked successfully.',
        data: { liked: true, total_likes: 2 },
      }),
    });
  });

  await page.route(`${API_URL}/runway/unlike`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: true,
        message: 'Unliked successfully.',
        data: { liked: false, total_likes: 0 },
      }),
    });
  });

  // Fashion news (F12): the list is paginated server-side; the article route is
  // more specific and registered after the list so Playwright checks it first.
  await page.route(/\/customer\/v2\/browse\/fashion-news/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(news),
    });
  });

  await page.route(
    /\/customer\/v2\/browse\/fashion-news\/\d+$/,
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(newsArticle),
      });
    },
  );

  // Serve a 1x1 image for media requests so product images never hit the
  // "unmocked dummy host" guard and trigger a real network load.
  await page.route(`${MEDIA_URL}/**`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
        'base64',
      ),
    });
  });
}
