import { http, HttpResponse } from 'msw';

import type { ProductCategory } from '@/api/endpoints/categories';
import type { CurrentUser } from '@/api/endpoints/current-user';
import type { Banner } from '@/api/endpoints/banners';
import type { CartLine } from '@/api/endpoints/cart';
import type { Address, State } from '@/api/endpoints/address';
import type { LogisticOption, LogisticState } from '@/api/endpoints/delivery';
import type { PaymentQuote } from '@/api/endpoints/payment-quote';
import type { Category, HomeData, Product } from '@/api/endpoints/home';
import type { ProductDetail } from '@/api/endpoints/product';
import type { RunwayVideo } from '@/api/endpoints/runway';
import type { SearchData, SearchProduct, StoreResult } from '@/api/endpoints/search';
import type {
  Follow,
  StoreDetail,
  StoreProduct,
  StoreSummary,
} from '@/api/endpoints/stores';
import type { ImageSearchProduct } from '@/features/discover/image-search/schema';

/** Matches the test env in `jest.setup.ts` (`EXPO_PUBLIC_API_URL`). */
export const API_URL = 'https://api.test';

/** Matches the test env in `jest.setup.ts` (`EXPO_PUBLIC_AUTH_URL`). */
export const AUTH_URL = 'https://auth.test';

export const currentUser: CurrentUser = {
  id: 1,
  fname: 'Ada',
  lname: 'Okafor',
  email: 'ada@example.com',
  phone: '234,8000000000',
  profilePic: null,
  dob: '1990-05-20',
  usertype_id: 1,
  status: true,
  usertype: { id: 1, name: 'Customer', store_id: null },
  addresses: [
    {
      id: 1,
      fname: 'Test',
      lname: 'User',
      phone: '234,8000000000',
      info: '',
      city: 'Ikeja',
      isDefault: true,
      state_id: 25,
      address: '1 Example Street',
      state: { id: 25, name: 'Lagos' },
    },
    {
      id: 2,
      fname: 'Test',
      lname: 'User',
      phone: '2348000000000',
      info: 'Near the market',
      city: 'Benin City',
      isDefault: false,
      state_id: 12,
      address: '2 Example Road',
      state: { id: 12, name: 'Edo' },
    },
  ],
  followings: [],
  user_badge: ['New User'],
};

export const states: State[] = [
  { id: 25, name: 'Lagos' },
  { id: 12, name: 'Edo' },
];

export const logisticStates: LogisticState[] = [
  { id: 25, name: 'Lagos' },
  { id: 12, name: 'Edo' },
];

export const areas: string[] = ['Ikeja', 'Kubwa'];

export const logistics: LogisticOption[] = [
  {
    logistic_id: 1,
    logistic_name: 'Kikae Logistics',
    state_id: 25,
    state_name: 'Lagos',
    area_id: 10,
    area: 'Ikeja',
    cost: 2000,
    extra_pickup_increment: 500,
  },
  {
    logistic_id: 2,
    logistic_name: 'Swift Delivery',
    state_id: 25,
    state_name: 'Lagos',
    area_id: 11,
    area: 'Ikeja',
    cost: 2500,
    extra_pickup_increment: 500,
  },
];

export const paymentQuote: PaymentQuote = {
  product_total: 12000,
  total_weight_in_kg: 23,
  logistic_base_fee: 2000,
  extra_pickup_fee: 500,
  extra_weight_fee: 100,
  logistic_charge: 2600,
  initial_total: 14600,
  discount: 600,
  final_total: 14000,
  coupon_message: 'Coupon applied! You saved ₦600',
  summary: {
    unique_vendor_locations: 2,
    extra_pickup_increment_per_vendor: 500,
    extra_weight_fee_per_kg: 100,
    extra_kg_charged: 3,
  },
};

export const addedAddress: Address = {
  id: 90,
  fname: 'Test',
  lname: 'User',
  phone: '234,8000000000',
  info: '',
  city: 'Ikeja',
  isDefault: true,
  state_id: 25,
  address: '1 Example Street',
  state: { id: 25, name: 'Lagos' },
};

export const updatedAddress: Address = {
  id: 88,
  fname: 'Test',
  lname: 'User',
  phone: '234,8000000000',
  info: '',
  city: 'Ikeja',
  isDefault: true,
  state_id: 25,
  address: '1 Example Street',
  state: { id: 25, name: 'Lagos' },
};

export const categories: ProductCategory[] = [
  {
    id: 1,
    name: 'Fashion',
    description: null,
    subcategories: [
      { id: 11, name: 'Men', productTypes: [{ id: 111, name: 'Shirts' }] },
    ],
  },
  { id: 2, name: 'Beauty', description: null, subcategories: [] },
];

export const getCurrentUserSuccess = http.post(`${API_URL}/currentUser`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: currentUser }),
);

export const getCurrentUserStatusFalse = http.post(
  `${API_URL}/currentUser`,
  () => HttpResponse.json({ status: false, message: 'Account deactivated' }),
);

export const getCurrentUserValidationError = http.post(
  `${API_URL}/currentUser`,
  () =>
    HttpResponse.json(
      {
        message: 'The given data was invalid.',
        errors: { email: ['The email field is required.'] },
      },
      { status: 422 },
    ),
);

export const getCurrentUserUnauthorized = http.post(
  `${API_URL}/currentUser`,
  () => HttpResponse.json({ message: 'Unauthenticated.' }, { status: 401 }),
);

export const getCurrentUserServerError = http.post(
  `${API_URL}/currentUser`,
  () => HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

export const getCurrentUserNetworkError = http.post(
  `${API_URL}/currentUser`,
  () => HttpResponse.error(),
);

export const getCurrentUserTimeout = http.post(`${API_URL}/currentUser`, () => {
  // Never resolves — lets the client's AbortController timeout kick in.
  return new Promise(() => {});
});

export const getCategoriesSuccess = http.get(`${API_URL}/v2/categories`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: categories }),
);

export const getCategoriesSchemaMismatch = http.get(
  `${API_URL}/v2/categories`,
  () =>
    HttpResponse.json({
      status: true,
      message: 'ok',
      data: [{ id: true, name: 123 }],
    }),
);

export const loginSuccess = http.post(`${AUTH_URL}/login`, () =>
  HttpResponse.json({
    token: 'token-1',
    success: 'You have logged in successfully.',
  }),
);

export const loginInvalid = http.post(`${AUTH_URL}/login`, () =>
  HttpResponse.json({
    errors: 'The credentials you provided could not be verified.',
  }),
);

export const loginUnverified = http.post(`${AUTH_URL}/login`, () =>
  HttpResponse.json({
    errors: 'Please verify your email address before logging in.',
  }),
);

export const loginNetworkError = http.post(`${AUTH_URL}/login`, () =>
  HttpResponse.error(),
);

/**
 * Register (auth base). The `user` here deliberately includes private fields
 * (`code`, `email_verification_code`, `my_code`, `password`) so the schema
 * privacy test can prove they never reach state. UNVERIFIED-CODE shape.
 */
export const registerSuccess = http.post(`${AUTH_URL}/register`, () =>
  HttpResponse.json({
    message: 'Your account has been created successfully.',
    user: {
      id: 2,
      fname: 'Ada',
      lname: 'Okafor',
      email: 'ada@example.com',
      code: '123456',
      email_verification_code: '654321',
      my_code: 'ABC123',
      password: 'should-never-leak',
    },
  }),
);

export const registerEmailExists = http.post(`${AUTH_URL}/register`, () =>
  HttpResponse.json(
    {
      message: 'The given data was invalid.',
      errors: { email: ['The email has already been taken.'] },
    },
    { status: 422 },
  ),
);

export const registerNetworkError = http.post(`${AUTH_URL}/register`, () =>
  HttpResponse.error(),
);

/** Resend / verify (api base). UNVERIFIED-CODE shapes. */
export const sendVerificationCodeSuccess = http.post(
  `${API_URL}/send-verification-code`,
  () =>
    HttpResponse.json({
      status: true,
      message: 'Verification code sent to your email address.',
      data: null,
    }),
);

export const sendVerificationCodeNetworkError = http.post(
  `${API_URL}/send-verification-code`,
  () => HttpResponse.error(),
);

export const confirmVerificationCodeSuccess = http.post(
  `${API_URL}/confirm-verification-code`,
  () =>
    HttpResponse.json({
      status: true,
      message: 'Email verified successfully.',
      data: null,
    }),
);

export const confirmVerificationCodeWrong = http.post(
  `${API_URL}/confirm-verification-code`,
  () =>
    HttpResponse.json({
      status: false,
      message: 'Invalid verification code.',
      data: null,
    }),
);

export const confirmVerificationCodeNetworkError = http.post(
  `${API_URL}/confirm-verification-code`,
  () => HttpResponse.error(),
);

/** Password reset (api base). UNVERIFIED-CODE shapes. */
export const sendResetCodeSuccess = http.post(`${API_URL}/sendCode`, () =>
  HttpResponse.json({
    status: true,
    message: 'Reset code sent to your email address.',
    data: null,
  }),
);

export const sendResetCodeNotRegistered = http.post(`${API_URL}/sendCode`, () =>
  HttpResponse.json({
    status: false,
    message: 'This email is not registered.',
    data: null,
  }),
);

export const sendResetCodeNetworkError = http.post(`${API_URL}/sendCode`, () =>
  HttpResponse.error(),
);

/** `data` deliberately includes the private `code`/`email_verification_code`. */
export const verifyResetCodeSuccess = http.post(`${API_URL}/verifyCode`, () =>
  HttpResponse.json({
    status: true,
    message: 'Reset code verified.',
    data: { id: 1, code: '123456', email_verification_code: '654321' },
  }),
);

export const verifyResetCodeWrong = http.post(`${API_URL}/verifyCode`, () =>
  HttpResponse.json({
    status: false,
    message: 'Invalid reset code.',
    data: null,
  }),
);

export const verifyResetCodeNetworkError = http.post(
  `${API_URL}/verifyCode`,
  () => HttpResponse.error(),
);

export const updatePasswordSuccess = http.post(
  `${API_URL}/updatePassword`,
  () =>
    HttpResponse.json({
      status: true,
      message: 'Password updated successfully.',
      data: null,
    }),
);

export const updatePasswordNetworkError = http.post(
  `${API_URL}/updatePassword`,
  () => HttpResponse.error(),
);

function makeHomeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    name: 'Ankara dress',
    price: 12000,
    old_price: 15000,
    status: 'approved',
    units: 5,
    thrift: false,
    made_in_nigeria: true,
    isMakeup: false,
    ratings: [{ rating: 4 }, { rating: 5 }],
    store: {
      id: 'store-1',
      name: 'Ada Threads',
      logo: 'profile-pic/logo.webp',
    },
    media: [{ url: 'profile-pic/dress.webp' }],
    likes: [],
    ...overrides,
  };
}

export const homeProducts: Product[] = [
  makeHomeProduct({ id: 1, name: 'Ankara dress', thrift: true }),
  makeHomeProduct({
    id: 2,
    name: 'Linen shirt',
    price: 0,
    old_price: null,
    units: 0,
    thrift: false,
    made_in_nigeria: false,
    ratings: [],
    store: { id: 'store-2', name: 'Kiki Lagos', logo: null },
    media: [{ url: 'profile-pic/shirt.webp' }],
  }),
  makeHomeProduct({
    id: 3,
    name: 'Glam bridal makeup',
    isMakeup: true,
    store: { id: 'store-1', name: 'Ada Threads', logo: 'profile-pic/logo.webp' },
    media: [{ url: 'profile-pic/makeup.webp' }],
  }),
];

export const trendingCategories: Category[] = [
  { id: 1, name: 'Fashion', product_count: 3, total_views: 10, image: null },
  { id: 2, name: 'Beauty', product_count: 0, total_views: 0, image: null },
];

export const homeData: HomeData = {
  new_arrivals: homeProducts,
  featured_products: [homeProducts[0]],
  thrift_products: [homeProducts[0]],
  freebies: [homeProducts[1]],
  trending_categories: trendingCategories,
};

const homeEnvelope = (data: unknown) =>
  HttpResponse.json({ status: true, message: 'ok', data });

export const getHomeSuccess = http.get(`${API_URL}/customer/v2/home`, () =>
  homeEnvelope(homeData),
);

export const getHomeEmpty = http.get(`${API_URL}/customer/v2/home`, () =>
  homeEnvelope({
    new_arrivals: [],
    featured_products: [],
    thrift_products: [],
    freebies: [],
    trending_categories: [],
  }),
);

export const getHomeOnlyNewArrivals = http.get(
  `${API_URL}/customer/v2/home`,
  () =>
    homeEnvelope({
      new_arrivals: homeProducts,
      featured_products: [],
      thrift_products: [],
      freebies: [],
      trending_categories: [],
    }),
);

export const getHomeStatusFalse = http.get(`${API_URL}/customer/v2/home`, () =>
  HttpResponse.json({ status: false, message: 'failed' }),
);

export const getHomeServerError = http.get(`${API_URL}/customer/v2/home`, () =>
  HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

/** Search fixtures (typed from `SearchData`). No private store-owner fields. */
export const searchProducts: SearchProduct[] = [
  {
    id: 243,
    name: 'Black Printed Tribal Pattern Hoodie',
    price: 20000,
    old_price: 27000,
    units: 5,
    thrift: false,
    ratings: [{ rating: 4 }],
    media: [{ url: 'profile-pic/Qu1w5.webp' }],
    shop: { id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b', name: 'Dexha Fashion' },
    likes: [],
    product_subcategory_id: 10,
    product_type_id: 43,
  },
  {
    id: 244,
    name: 'White linen shirt',
    price: 8000,
    old_price: null,
    units: 3,
    thrift: true,
    ratings: [{ rating: 5 }, { rating: 4 }],
    media: [{ url: 'profile-pic/shirt.webp' }],
    shop: { id: 'store-2', name: 'Kiki Lagos' },
    likes: [],
    product_subcategory_id: 11,
    product_type_id: 44,
  },
  {
    id: 245,
    name: 'Glam bridal makeup',
    price: 25000,
    old_price: null,
    units: -1,
    thrift: null,
    isMakeup: true,
    ratings: [],
    media: [{ url: 'profile-pic/makeup.webp' }],
    shop: { id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b', name: 'Dexha Fashion' },
    likes: [],
    product_subcategory_id: null,
    product_type_id: null,
  },
];

export const searchStores: StoreResult[] = [
  {
    id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
    name: 'Dexha Fashion',
    logo: 'profile-pic/Hb.webp',
  },
];

export const searchData: SearchData = {
  products: searchProducts,
  stores: searchStores,
};

const searchEnvelope = (data: unknown) =>
  HttpResponse.json({ status: true, message: 'Search results', data });

export const getSearchSuccess = http.post(`${API_URL}/searchProducts`, () =>
  searchEnvelope(searchData),
);

export const getSearchEmpty = http.post(`${API_URL}/searchProducts`, () =>
  searchEnvelope({ products: null, stores: null }),
);

export const getSearchServerError = http.post(`${API_URL}/searchProducts`, () =>
  HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

/** Image-search fixtures (typed from `ImageSearchProduct`). No shop/ratings/likes. */
export const imageSearchProducts: ImageSearchProduct[] = [
  {
    id: 243,
    name: 'Black Printed Tribal Pattern Hoodie',
    price: 20000,
    old_price: 27000,
    units: 5,
    thrift: false,
    media: [{ url: 'profile-pic/Qu1w5.webp' }],
  },
];

export const getImageSearchSuccess = http.post(
  `${API_URL}/products/image-search`,
  () =>
    HttpResponse.json({
      success: true,
      products: imageSearchProducts,
      message: 'Products found.',
    }),
);

export const getImageSearchEmpty = http.post(
  `${API_URL}/products/image-search`,
  () => HttpResponse.json({ success: true, products: [] }),
);

export const likeProductSuccess = http.post(`${API_URL}/likeProduct`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: { liked: true } }),
);

export const likeProductFailure = http.post(`${API_URL}/likeProduct`, () =>
  HttpResponse.json({ status: false, message: 'failed' }),
);

/** Sanitized product-detail fixture (private store fields are never declared). */
export const productDetail: ProductDetail = {
  id: 248,
  name: 'Test Makeup',
  price: 15000,
  old_price: null,
  status: 'approved',
  units: 1,
  thrift: null,
  description: 'nothing special',
  media: [{ url: 'profile-pic/4wVdoWCrqS2PmgGlZoie9Xp7F16imsbirYhVuZgf.webp' }],
  sizes: [
    { id: 1, size: 'S' },
    { id: 2, size: 'M' },
  ],
  colours: [{ id: 3, name: 'Red' }],
  ratings: [{ rating: 5 }],
  store: {
    id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
    name: 'Dexha Fashion',
    logo: 'profile-pic/HbOWcM4L28t87NKJddbduuUUHCUOQqfTQZo7ivp4.webp',
  },
  likes: [],
  isMakeup: true,
  offer: 'home',
  coverages: [{ area: 'Ugbowo', fee: 5000 }],
  availability: [{ dated: 'Sunday,06:00 - 18:00', available: true }],
};

/** Normal (non-makeup) product fixture — add-to-cartable. */
export const normalProduct: ProductDetail = {
  id: 1,
  name: 'Ankara dress',
  price: 12000,
  old_price: 15000,
  status: 'approved',
  units: 5,
  thrift: true,
  description: 'A hand-dyed ankara maxi dress, made in Lagos.',
  media: [{ url: 'profile-pic/dress.webp' }],
  sizes: [
    { id: 1, size: 'S' },
    { id: 2, size: 'M' },
  ],
  colours: [{ id: 3, name: 'Red' }],
  ratings: [{ rating: 5 }],
  store: { id: 'store-1', name: 'Ada Threads', logo: 'profile-pic/logo.webp' },
  likes: [],
  isMakeup: false,
  coverages: [],
  availability: [],
};

/** Freebie (`price === 0`) fixture — never added to the cart. */
export const freebieProduct: ProductDetail = {
  ...normalProduct,
  id: 2,
  name: 'Free tote bag',
  price: 0,
  old_price: null,
};

/** One sanitized `getCart` line (no private shop/user fields). */
export const cartLine: CartLine = {
  id: 738,
  units: 1,
  size_id: 425,
  color_id: 476,
  isCustom: '0',
  available_id: null,
  product: {
    id: 243,
    name: 'Black Printed Tribal Pattern Hoodie',
    price: 20000,
    old_price: 27000,
    units: 10,
    status: 'approved',
    isMakeup: false,
    thrift: false,
    media: [{ url: 'profile-pic/product-243.webp' }],
    sizes: [
      { id: 424, size: '42' },
      { id: 425, size: '30' },
    ],
    colours: [{ id: 476, name: 'Black' }],
  },
};

export const getCartSuccess = http.post(`${API_URL}/getCart`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: [cartLine] }),
);

export const getCartEmpty = http.post(`${API_URL}/getCart`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: [] }),
);

export const addToCartSuccess = http.post(`${API_URL}/addToCart`, () =>
  HttpResponse.json({ success: true, message: 'Successfully added to cart.' }),
);

export const updateCartSuccess = http.post(`${API_URL}/updateCart`, () =>
  HttpResponse.json({
    status: true,
    message: 'ok',
    data: { ...cartLine, units: 3 },
  }),
);

export const removeFromCartSuccess = http.post(
  `${API_URL}/removeFromCart`,
  () => HttpResponse.json({ status: true, message: 'ok' }),
);

export const getStatesSuccess = http.get(`${API_URL}/getStates`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: states }),
);

export const addUserAddressSuccess = http.post(
  `${API_URL}/addUserAddress`,
  () =>
    HttpResponse.json({
      status: true,
      message: "Successfully added user's address.",
      data: addedAddress,
    }),
);

export const updateUserAddressSuccess = http.post(
  `${API_URL}/updateUserAddress`,
  () =>
    HttpResponse.json({
      status: true,
      message: "Successfully updated the user's address.",
      data: updatedAddress,
    }),
);

export const deleteUserAddressSuccess = http.post(
  `${API_URL}/deleteUserAddress`,
  () => HttpResponse.json({ status: true, message: 'ok' }),
);

export const getLogisticStatesSuccess = http.get(
  `${API_URL}/uniqueLogisticState`,
  () => HttpResponse.json({ message: 'ok', states: logisticStates }),
);

export const getAreasSuccess = http.post(
  `${API_URL}/uniqueLogisticStateArea`,
  () => HttpResponse.json({ message: 'ok', areas }),
);

export const getLogisticsSuccess = http.post(
  `${API_URL}/stateAreaLogistic`,
  () => HttpResponse.json({ message: 'ok', logistics }),
);

export const getPaymentQuoteSuccess = http.post(`${API_URL}/getPayment`, () =>
  HttpResponse.json(paymentQuote),
);

export const initiatePaymentSuccess = http.post(
  `${API_URL}/payments/initiate`,
  () =>
    HttpResponse.json({
      status: true,
      authorization_url: 'https://checkout.paystack.com/test-token',
    }),
);

export const initiatePaymentServerError = http.post(
  `${API_URL}/payments/initiate`,
  () =>
    HttpResponse.json(
      { status: false, message: 'Paystack initialization failed.' },
      { status: 500 },
    ),
);

const productEnvelope = (data: unknown) =>
  HttpResponse.json({ status: true, message: 'ok', data });

export const getProductSuccess = http.get(`${API_URL}/getProduct/:id`, () =>
  productEnvelope(productDetail),
);

export const getProductNonApproved = http.get(`${API_URL}/getProduct/:id`, () =>
  productEnvelope({ ...productDetail, status: 'rejected' }),
);

export const getProductNotFound = http.get(`${API_URL}/getProduct/:id`, () =>
  HttpResponse.json({ message: 'Not found' }, { status: 404 }),
);

export const getProductStatusFalse = http.get(`${API_URL}/getProduct/:id`, () =>
  HttpResponse.json({ status: false, message: 'failed' }),
);

export const getProductEmpty = http.get(`${API_URL}/getProduct/:id`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: null }),
);

export const getProductServerError = http.get(`${API_URL}/getProduct/:id`, () =>
  HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

export const getProductLoading = http.get(`${API_URL}/getProduct/:id`, () => {
  // Never resolves — keeps the query in the loading state.
  return new Promise(() => {});
});

export const trackProductViewSuccess = http.post(
  `${API_URL}/products/:id/views`,
  () => HttpResponse.json({ status: true, message: 'View added', views: 4 }),
);

export const trackProductViewServerError = http.post(
  `${API_URL}/products/:id/views`,
  () => HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

/** Deliberately out of order — the carousel sorts by `position`. */
export const banners: Banner[] = [
  {
    id: 3,
    title: 'Stores',
    text: 'View Various Stores',
    file: 'profile-pic/stores.webp',
    position: 2,
    url: '/stores',
  },
  {
    id: 4,
    title: 'Freebies',
    text: 'View Freebies',
    file: 'profile-pic/freebies.webp',
    position: 3,
    url: '/freebies',
  },
  {
    id: 1,
    title: 'Makeup',
    text: 'View Makeup services',
    file: 'profile-pic/makeup.webp',
    position: 1,
    url: '/',
  },
];

export const getBannersSuccess = http.get(`${API_URL}/banners/all`, () =>
  HttpResponse.json({ status: true, data: banners }),
);

export const getBannersEmpty = http.get(`${API_URL}/banners/all`, () =>
  HttpResponse.json({ status: true, data: [] }),
);

export const getBannersServerError = http.get(`${API_URL}/banners/all`, () =>
  HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

export const getBannersStatusFalse = http.get(`${API_URL}/banners/all`, () =>
  HttpResponse.json({ status: false, message: 'failed' }),
);

/** Store fixtures (typed from `stores.ts` schemas). No private owner fields. */
export const storeSummaries: StoreSummary[] = [
  {
    id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
    name: 'Dexha Fashion',
    primary_media: 'profile-pic/Hb.webp',
    logo: 'profile-pic/cover.webp',
  },
  {
    id: 'store-2',
    name: 'Kiki Lagos',
    primary_media: null,
    logo: 'profile-pic/kiki.webp',
  },
];

export const storeDetail: StoreDetail = {
  id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
  name: 'Dexha Fashion',
  logo: 'profile-pic/cover.webp',
  primary_media: 'profile-pic/Hb.webp',
  description: 'Trendy streetwear and made-in-Nigeria pieces.',
  address: '12 Broad Street, Lagos Island',
  phone: '234,8000000000',
  views: 120,
  user_id: 9,
};

export const storeProducts: StoreProduct[] = [
  {
    id: 243,
    name: 'Black Printed Tribal Pattern Hoodie',
    price: 20000,
    old_price: 27000,
    units: 5,
    thrift: false,
    ratings: [{ rating: 4 }],
    media: [{ url: 'profile-pic/Qu1w5.webp' }],
    shop: {
      id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
      name: 'Dexha Fashion',
    },
    likes: [],
  },
  {
    id: 244,
    name: 'Glam bridal makeup',
    price: 25000,
    old_price: null,
    units: -1,
    thrift: null,
    isMakeup: true,
    ratings: [],
    media: [{ url: 'profile-pic/makeup.webp' }],
    shop: {
      id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
      name: 'Dexha Fashion',
    },
    likes: [],
  },
];

export const storeFollowers: Follow[] = [
  { id: 1, store_id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b', user_id: 7 },
];

export const storeLikes = [{ id: 1 }, { id: 2 }];

export const getStoresSuccess = http.get(`${API_URL}/getStores`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: storeSummaries }),
);

export const getStoresEmpty = http.get(`${API_URL}/getStores`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: [] }),
);

export const getStoresServerError = http.get(`${API_URL}/getStores`, () =>
  HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

export const getStoreSuccess = http.get(`${API_URL}/store/get/:id`, () =>
  HttpResponse.json({ success: true, store: storeDetail }),
);

export const getStoreNotFound = http.get(`${API_URL}/store/get/:id`, () =>
  HttpResponse.json({ message: 'Store not found!' }, { status: 404 }),
);

export const getStoreServerError = http.get(`${API_URL}/store/get/:id`, () =>
  HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

export const getStoreProductsSuccess = http.post(
  `${API_URL}/getStoreProducts`,
  () => HttpResponse.json({ status: true, message: 'ok', data: storeProducts }),
);

export const getStoreProductsEmpty = http.post(
  `${API_URL}/getStoreProducts`,
  () => HttpResponse.json({ status: true, message: 'ok', data: [] }),
);

export const getStoreProductsServerError = http.post(
  `${API_URL}/getStoreProducts`,
  () => HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

/**
 * Raw `/getProducts` list. Includes fake private store-owner fields (email,
 * phone, balance, hash, user, subscriptions) that the `ProductListSchema`
 * drops — the privacy test asserts they never reach state.
 */
export const productsRawData = [
  {
    id: 244,
    name: 'Glam bridal makeup',
    price: 25000,
    old_price: null,
    status: 'approved',
    units: -1,
    isMakeup: 1,
    thrift: null,
    offer: 'both',
    coverages: [
      { area: 'Ugbowo', fee: 5000 },
      { area: 'Ikoyi', fee: 10000 },
    ],
    media: [{ id: 1, url: 'profile-pic/makeup.webp' }],
    state: { id: 12, name: 'Edo' },
    shop: {
      id: 'store-1',
      name: 'Dexha Fashion',
      state: { id: 12, name: 'Edo' },
      email: 'owner@example.com',
      phone: '234,8000000000',
      balance: 5000,
      hash: 'secret-hash',
      user: { fname: 'Ada', lname: 'Okafor', email: 'ada@example.com' },
      subscriptions: [{ id: 1 }],
    },
  },
  {
    id: 245,
    name: 'Studio glam package',
    price: 40000,
    old_price: null,
    status: 'approved',
    units: -1,
    isMakeup: 1,
    thrift: null,
    offer: 'studio',
    coverages: [{ area: 'Lekki', fee: 0 }],
    media: [{ id: 2, url: 'profile-pic/makeup-2.webp' }],
    state: { id: 25, name: 'Lagos' },
    shop: {
      id: 'store-2',
      name: 'Kiki Lagos',
      state: { id: 25, name: 'Lagos' },
      email: 'kiki@example.com',
      phone: '234,9000000000',
      balance: 0,
      hash: 'secret-hash-2',
      user: { fname: 'Kiki', lname: 'Lagos', email: 'kiki@example.com' },
      subscriptions: [],
    },
  },
  {
    id: 246,
    name: 'Home bridal look',
    price: 15000,
    old_price: null,
    status: 'approved',
    units: -1,
    isMakeup: 1,
    thrift: null,
    offer: 'home',
    coverages: [{ area: 'Ugbowo', fee: 3000 }],
    media: [{ id: 3, url: 'profile-pic/makeup-3.webp' }],
    state: null,
    shop: {
      id: 'store-1',
      name: 'Dexha Fashion',
      state: { id: 12, name: 'Edo' },
      email: 'owner@example.com',
      phone: '234,8000000000',
      balance: 5000,
      hash: 'secret-hash',
      user: { fname: 'Ada', lname: 'Okafor', email: 'ada@example.com' },
      subscriptions: [{ id: 1 }],
    },
  },
  {
    id: 243,
    name: 'Black Printed Tribal Pattern Hoodie',
    price: 20000,
    old_price: 27000,
    status: 'approved',
    units: 5,
    isMakeup: 0,
    thrift: false,
    offer: null,
    coverages: [],
    media: [{ id: 4, url: 'profile-pic/Qu1w5.webp' }],
    state: null,
    shop: {
      id: 'store-1',
      name: 'Dexha Fashion',
      state: { id: 12, name: 'Edo' },
      email: 'owner@example.com',
      phone: '234,8000000000',
      balance: 5000,
      hash: 'secret-hash',
      user: { fname: 'Ada', lname: 'Okafor', email: 'ada@example.com' },
      subscriptions: [{ id: 1 }],
    },
  },
];

export const getProductsSuccess = http.post(`${API_URL}/getProducts`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: productsRawData }),
);

export const getProductsEmpty = http.post(`${API_URL}/getProducts`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: [] }),
);

export const getProductsServerError = http.post(`${API_URL}/getProducts`, () =>
  HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

export const getStoreFollowersSuccess = http.post(
  `${API_URL}/getFollowers`,
  () => HttpResponse.json({ status: true, message: 'ok', data: storeFollowers }),
);

export const getStoreFollowersEmpty = http.post(
  `${API_URL}/getFollowers`,
  () => HttpResponse.json({ status: true, message: 'ok', data: [] }),
);

export const getStoreLikesSuccess = http.post(`${API_URL}/getStoreLikes`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: storeLikes }),
);

export const followStoreSuccess = http.post(`${API_URL}/storeFollower`, () =>
  HttpResponse.json({
    status: true,
    message: 'You are now following this store.',
    data: storeFollowers,
  }),
);

export const followStoreAlreadyFollowing = http.post(
  `${API_URL}/storeFollower`,
  () =>
    HttpResponse.json({
      status: false,
      message: 'You are currently following this store.',
      data: storeFollowers,
    }),
);

export const unfollowStoreSuccess = http.post(
  `${API_URL}/deleteFollowing`,
  () =>
    HttpResponse.json({
      status: true,
      message: 'Successfully unfollowed store.',
      data: [],
    }),
);
/** Runway ("Boomerang") fixtures. */

export const runwayVideo: RunwayVideo = {
  id: 24,
  store_id: 'store-2',
  url: 'videos/example-24.mp4',
  compression_status: 'compressed',
  title: 'Test',
  description: 'Testing',
  created_at: '2026-05-29T05:41:03.000000Z',
  likes_count: 1,
  comments_count: 1,
  products: [
    {
      product: {
        id: 242,
        name: 'Beige Short Sleeve Polo Shirt',
        price: 0,
        old_price: 0,
        status: 'approved',
        units: 4,
        isMakeup: false,
        thrift: true,
        media: [{ url: 'profile-pic/product.webp' }],
      },
    },
  ],
  comments: [
    {
      id: 43,
      user_id: 264,
      parent_id: 0,
      comment: 'This is a comment',
      created_at: '2026-10-07T04:50:42.000000Z',
      user: { id: 264, fname: 'Test', lname: 'User', profilePic: null },
    },
  ],
  likes: [{ user_id: 264 }],
};

export const runwayVideoTwo: RunwayVideo = {
  ...runwayVideo,
  id: 25,
  store_id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
  title: 'Second video',
  description: '',
  compression_status: 'skipped',
  likes_count: 0,
  comments_count: 0,
  comments: [],
  likes: [],
};

/**
 * Raw payload (UNVERIFIED-CODE shape) that embeds private store-owner data the
 * schema must drop: `products[].product.shop` (owner `user`, `subscriptions`,
 * other `videos`), product `ratings`/`reviews`/`likes`, `store_products`, and
 * comment `user.email` + `updated_at`. The second video's `skipped`
 * compression_status must NOT hide it.
 */
export const runwayRawData = [
  {
    id: 24,
    store_id: 'store-2',
    url: 'videos/example-24.mp4',
    compression_status: 'compressed',
    original_size_bytes: 1938572,
    compressed_size_bytes: 1907761,
    title: 'Test',
    description: 'Testing',
    created_at: '2026-05-29T05:41:03.000000Z',
    likes_count: 1,
    comments_count: 1,
    products: [
      {
        id: 44,
        runway_id: 24,
        product_id: 242,
        product: {
          id: 242,
          name: 'Beige Short Sleeve Polo Shirt',
          price: 0,
          old_price: 0,
          status: 'approved',
          units: 4,
          isMakeup: 0,
          thrift: true,
          media: [{ id: 671, url: 'profile-pic/product.webp' }],
          shop: {
            id: '00000000-0000-4000-8000-000000000002',
            name: 'PRIVATE SHOP NAME',
            user: { fname: 'Sample', lname: 'Owner', email: 'owner@example.com' },
            subscriptions: [{ id: 1 }],
            videos: [{ id: 9, url: 'videos/other.mp4' }],
          },
          ratings: [{ id: 1, rating: 5 }],
          reviews: [{ id: 1, review: 'private review' }],
          likes: [{ id: 1, user_id: 5 }],
        },
      },
    ],
    comments: [
      {
        id: 43,
        user_id: 264,
        runway_id: 24,
        parent_id: 0,
        comment: 'This is a comment',
        created_at: '2026-10-07T04:50:42.000000Z',
        updated_at: '2026-10-07T04:50:42.000000Z',
        user: {
          id: 264,
          fname: 'Test',
          lname: 'User',
          email: 'test@example.com',
          profilePic: null,
        },
      },
    ],
    store_products: [{ id: 999, name: 'Private product' }],
    likes: [{ id: 7, user_id: 264, runway_id: 24 }],
  },
  {
    id: 25,
    store_id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
    url: 'videos/example-25.mp4',
    compression_status: 'skipped',
    title: 'Second video',
    description: null,
    created_at: '2026-05-30T05:41:03.000000Z',
    likes_count: 0,
    comments_count: 0,
    products: [],
    comments: [],
    store_products: [],
    likes: [],
  },
];

export const getRunwaySuccess = http.post(`${API_URL}/getBoomerangs`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: runwayRawData }),
);

export const getRunwayEmpty = http.post(`${API_URL}/getBoomerangs`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: [] }),
);

export const getRunwayServerError = http.post(`${API_URL}/getBoomerangs`, () =>
  HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

/** Raw `/getBoomerangs {store_id}` list — heavy fields dropped by `StoreRunwayRowSchema`. */
export const storeRunwayRawData = [
  {
    id: 24,
    store_id: 'store-1',
    url: 'videos/example-24.mp4',
    compression_status: 'compressed',
    title: 'Bridal glam tutorial',
    description: 'How to achieve a flawless bridal look.',
    created_at: '2026-05-29T05:41:03.000000Z',
    likes_count: 12,
    comments_count: 3,
    products: [{ id: 44, product: { id: 242, name: 'Private product' } }],
    comments: [{ id: 43, comment: 'private comment' }],
    likes: [{ id: 7, user_id: 264 }],
  },
  {
    id: 25,
    store_id: 'store-1',
    url: 'videos/example-25.mp4',
    compression_status: 'skipped',
    title: 'Second video',
    description: null,
    created_at: '2026-05-30T05:41:03.000000Z',
    likes_count: 0,
    comments_count: 0,
    products: [],
    comments: [],
    likes: [],
  },
];

export const getStoreRunwaySuccess = http.post(`${API_URL}/getBoomerangs`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: storeRunwayRawData }),
);

export const getStoreRunwayEmpty = http.post(`${API_URL}/getBoomerangs`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: [] }),
);

export const runwayLikeSuccess = http.post(`${API_URL}/runway/like`, () =>
  HttpResponse.json({
    status: true,
    message: 'Liked successfully.',
    data: { liked: true, total_likes: 2 },
  }),
);

export const runwayUnlikeSuccess = http.post(`${API_URL}/runway/unlike`, () =>
  HttpResponse.json({
    status: true,
    message: 'Unliked successfully.',
    data: { liked: false, total_likes: 0 },
  }),
);

export const runwayLikeFailure = http.post(`${API_URL}/runway/like`, () =>
  HttpResponse.json({ status: false, message: 'failed' }),
);

export const storeRunwayCommentSuccess = http.post(
  `${API_URL}/storeRunwayComments`,
  () =>
    HttpResponse.json({
      status: true,
      message: 'Comment made successfully.',
      data: {
        id: 99,
        user_id: 1,
        runway_id: 24,
        parent_id: 0,
        comment: 'A new comment',
        created_at: '2026-11-25T00:00:00.000000Z',
        updated_at: '2026-11-25T00:00:00.000000Z',
        user: {
          id: 1,
          fname: 'Ada',
          lname: 'Okafor',
          email: 'ada@example.com',
          profilePic: null,
        },
      },
    }),
);

export const storeRunwayCommentFailure = http.post(
  `${API_URL}/storeRunwayComments`,
  () => HttpResponse.json({ status: false, message: 'failed' }),
);



/** Fashion news (F12) fixtures — the list payload carries full `content`, which the LIST schema drops. */
export const newsRawItems = [
  {
    id: 1,
    title: 'Ankara trends for the season',
    content: 'First paragraph.\n\nSecond paragraph.',
    excerpt: 'A look at ankara',
    image: 'profile-pic/ankara.webp',
    status: 'published',
    published_at: '2026-11-01T10:00:00.000000Z',
    author: 'Ada',
    updated_at: '2026-11-02T10:00:00.000000Z',
    author_id: 99,
  },
  {
    id: 2,
    title: 'Scheduled story',
    content: 'Not yet visible.',
    excerpt: null,
    image: null,
    status: 'published',
    published_at: '2099-01-01T00:00:00.000000Z',
    author: 'Editor',
    updated_at: null,
    author_id: null,
  },
  {
    id: 3,
    title: 'Draft story',
    content: 'Draft.',
    excerpt: null,
    image: null,
    status: 'draft',
    published_at: null,
    author: null,
  },
];

export const newsArticle = {
  id: 1,
  title: 'Ankara trends for the season',
  content: 'First paragraph.\n\nSecond paragraph with <b>plain text</b>.',
  excerpt: 'A look at ankara',
  image: 'profile-pic/ankara.webp',
  status: 'published',
  published_at: '2026-11-01T10:00:00.000000Z',
  author: 'Ada',
};

const newsListEnvelope = (data: unknown) =>
  HttpResponse.json({
    status: true,
    message: 'Fashion news retrieved successfully.',
    data,
  });

export const getNewsListSuccess = http.get(
  `${API_URL}/customer/v2/browse/fashion-news`,
  () =>
    newsListEnvelope({
      current_page: 1,
      last_page: 1,
      per_page: 20,
      total: 2,
      data: newsRawItems,
    }),
);

export const getNewsListEmpty = http.get(
  `${API_URL}/customer/v2/browse/fashion-news`,
  () =>
    newsListEnvelope({
      current_page: 1,
      last_page: 1,
      per_page: 20,
      total: 0,
      data: [],
    }),
);

export const getNewsListServerError = http.get(
  `${API_URL}/customer/v2/browse/fashion-news`,
  () => HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

export const getNewsArticleSuccess = http.get(
  `${API_URL}/customer/v2/browse/fashion-news/:id`,
  () =>
    HttpResponse.json({
      status: true,
      message: 'Fashion news retrieved successfully.',
      data: newsArticle,
    }),
);

export const getNewsArticleNotFound = http.get(
  `${API_URL}/customer/v2/browse/fashion-news/:id`,
  () =>
    HttpResponse.json(
      { status: false, message: 'Fashion news not found.', data: null },
      { status: 404 },
    ),
);

export const getNewsArticleServerError = http.get(
  `${API_URL}/customer/v2/browse/fashion-news/:id`,
  () => HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

/** Default handlers registered in `jest.setup.ts`. */
export const handlers = [
  getCurrentUserSuccess,
  getCategoriesSuccess,
  getHomeSuccess,
  getBannersSuccess,
];
