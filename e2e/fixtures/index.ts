import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

/**
 * Typed JSON fixtures for the e2e backend mocks. The shapes mirror the app's
 * sanitized MSW handlers (which in turn were derived from the real backend
 * responses), but they are declared here standalone so the test process never
 * imports `src/config/env` (whose EXPO_PUBLIC_* values are inlined at build
 * time, not present at test runtime).
 */

const FIXTURES_DIR = join(process.cwd(), 'e2e', 'fixtures');

const LoginSuccessSchema = z.object({
  token: z.string().min(1),
  success: z.string().optional(),
});

const LoginErrorSchema = z.object({
  errors: z.string().min(1),
});

const UsertypeSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string().optional(),
  store_id: z.union([z.number().int(), z.string()]).nullable().optional(),
});

const AddressSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  address: z.string(),
  state_id: z.union([z.number().int(), z.string()]).nullable().optional(),
  city: z.string().nullable().optional(),
  isDefault: z.union([z.boolean(), z.number(), z.string()]).optional(),
  fname: z.string().nullable().optional(),
  lname: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  info: z.string().nullable().optional(),
  state: z
    .object({
      id: z.union([z.number().int(), z.string()]),
      name: z.string(),
    })
    .nullable()
    .optional(),
});

const CurrentUserSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  fname: z.string(),
  lname: z.string(),
  email: z.string(),
  phone: z.string().nullable().optional(),
  profilePic: z.string().nullable().optional(),
  dob: z.string().optional(),
  usertype_id: z.number().int(),
  status: z.boolean().optional(),
  usertype: UsertypeSchema.nullable().optional(),
  addresses: z.array(AddressSchema).optional(),
  followings: z.array(z.object({}).passthrough()).optional(),
  user_badge: z.array(z.string()).optional(),
});

const CurrentUserEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: CurrentUserSchema,
});

const ProductTypeSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
});

const ProductSubcategorySchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  productTypes: z.array(ProductTypeSchema).optional(),
});

const ProductCategorySchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  description: z.string().nullable().optional(),
  subcategories: z.array(ProductSubcategorySchema).optional(),
});

const CategoriesEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.array(ProductCategorySchema),
});

const SearchShopSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
});

const SearchProductSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  price: z.number(),
  old_price: z.number().nullable(),
  units: z.number().int(),
  thrift: z.boolean().nullable(),
  ratings: z.array(z.object({ rating: z.number() })),
  media: z.array(z.object({ url: z.string().nullable() })),
  shop: SearchShopSchema.nullable(),
  likes: z.array(
    z.object({
      user_id: z.union([z.number().int(), z.string()]),
      like: z.union([z.boolean(), z.number()]),
    }),
  ),
  product_subcategory_id: z.union([z.number().int(), z.string()]).nullable().optional(),
  product_type_id: z.union([z.number().int(), z.string()]).nullable().optional(),
});

const SearchStoreSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  logo: z.string().nullable(),
});

const SearchEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.object({
    products: z.array(SearchProductSchema),
    stores: z.array(SearchStoreSchema),
  }),
});

const ImageSearchProductSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  price: z.number(),
  old_price: z.number().nullable(),
  units: z.number().int(),
  thrift: z.boolean().nullable(),
  media: z.array(z.object({ url: z.string().nullable() })),
});

const ImageSearchResponseSchema = z.object({
  success: z.boolean(),
  products: z.array(ImageSearchProductSchema),
  message: z.string().optional(),
});

const MediaSchema = z.object({
  url: z.string().nullable(),
});

const StoreSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  logo: z.string().nullable(),
});

const LikeSchema = z.object({
  user_id: z.union([z.number().int(), z.string()]),
  like: z.union([z.boolean(), z.number()]),
});

const HomeProductSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  price: z.number(),
  old_price: z.number().nullable(),
  status: z.string(),
  units: z.number().int(),
  thrift: z.boolean().nullable(),
  made_in_nigeria: z.boolean().optional(),
  rating: z.number().nullable(),
  store: StoreSchema,
  media: z.array(MediaSchema),
  likes: z.array(LikeSchema),
});

const HomeCategorySchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  product_count: z.number().int(),
  total_views: z.number().int(),
  image: z.string().nullable(),
});

const HomeDataSchema = z.object({
  new_arrivals: z.array(HomeProductSchema),
  featured_products: z.array(HomeProductSchema),
  thrift_products: z.array(HomeProductSchema),
  freebies: z.array(HomeProductSchema),
  trending_categories: z.array(HomeCategorySchema),
});

const HomeEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: HomeDataSchema,
});

const BannerSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  title: z.string(),
  text: z.string(),
  file: z.string(),
  position: z.number().int(),
  url: z.string(),
});

const BannerEnvelopeSchema = z.object({
  status: z.boolean(),
  data: z.array(BannerSchema),
});

const ProductDetailSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  old_price: z.number().nullable(),
  price: z.number(),
  name: z.string(),
  status: z.string(),
  description: z.string().nullable().optional(),
  units: z.number().int(),
  thrift: z.boolean().nullable(),
  media: z.array(z.object({ url: z.string().nullable() })),
  sizes: z.array(
    z.object({
      id: z.union([z.number().int(), z.string()]),
      size: z.string(),
    }),
  ),
  colours: z.array(
    z.object({
      id: z.union([z.number().int(), z.string()]),
      name: z.string(),
    }),
  ),
  ratings: z.array(z.object({ rating: z.number() })),
  store: z.object({
    id: z.union([z.number().int(), z.string()]),
    name: z.string(),
    logo: z.string().nullable(),
  }),
  likes: z.array(
    z.object({
      user_id: z.union([z.number().int(), z.string()]),
      like: z.union([z.boolean(), z.number()]),
    }),
  ),
  isMakeup: z.union([z.boolean(), z.number(), z.null()]).optional(),
  coverages: z.array(
    z.object({ area: z.string(), fee: z.union([z.number(), z.string()]) }),
  ),
  availability: z.array(
    z.object({
      dated: z.string(),
      available: z.union([z.boolean(), z.number()]),
    }),
  ),
});

const ProductEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: ProductDetailSchema,
});

const CartSizeSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  size: z.string(),
});

const CartColourSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
});

const CartProductSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  price: z.number(),
  old_price: z.number().nullable(),
  units: z.number().int(),
  status: z.string(),
  isMakeup: z.union([z.boolean(), z.number(), z.null()]).optional(),
  thrift: z.boolean().nullable(),
  media: z.array(z.object({ url: z.string().nullable() })),
  sizes: z.array(CartSizeSchema),
  colours: z.array(CartColourSchema),
});

const CartLineSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  units: z.number().int(),
  size_id: z.union([z.number().int(), z.string()]).nullable().optional(),
  color_id: z.union([z.number().int(), z.string()]).nullable().optional(),
  isCustom: z.string(),
  available_id: z.union([z.number().int(), z.string()]).nullable().optional(),
  product: CartProductSchema,
});

const CartEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.array(CartLineSchema),
});

const LogisticStateSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
});

const LogisticStatesEnvelopeSchema = z.object({
  message: z.string(),
  states: z.array(LogisticStateSchema),
});

const AreasEnvelopeSchema = z.object({
  message: z.string(),
  areas: z.array(z.string()),
});

const LogisticOptionSchema = z.object({
  logistic_id: z.union([z.number().int(), z.string()]),
  logistic_name: z.string(),
  state_id: z.union([z.number().int(), z.string()]),
  state_name: z.string(),
  area_id: z.union([z.number().int(), z.string()]),
  area: z.string(),
  cost: z.number(),
  extra_pickup_increment: z.number(),
});

const LogisticsEnvelopeSchema = z.object({
  message: z.string(),
  logistics: z.array(LogisticOptionSchema),
});

const PaymentQuoteSchema = z.object({
  product_total: z.number(),
  total_weight_in_kg: z.number(),
  logistic_base_fee: z.number(),
  extra_pickup_fee: z.number(),
  extra_weight_fee: z.number(),
  logistic_charge: z.number(),
  initial_total: z.number(),
  discount: z.number(),
  final_total: z.number(),
  coupon_message: z.string(),
  summary: z.object({
    unique_vendor_locations: z.number(),
    extra_pickup_increment_per_vendor: z.number(),
    extra_weight_fee_per_kg: z.number(),
    extra_kg_charged: z.number(),
  }),
});

const OrderProductSchema = z.object({
  name: z.string(),
  media: z.array(z.object({ url: z.string().nullable() })).nullable().optional(),
});

const OrderTransactionSchema = z.object({
  tx_ref: z.string(),
  order_total: z.union([z.number(), z.string()]).nullable().optional(),
  logistic_fee: z.union([z.number(), z.string()]).nullable().optional(),
  amount_paid: z.union([z.number(), z.string()]).nullable().optional(),
});

const OrderSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  status: z.string(),
  created_at: z.string(),
  name: z.string().nullable().optional(),
  units: z.number().int(),
  price: z.number(),
  product: OrderProductSchema.nullable().optional(),
  sizes: z.array(z.object({ size: z.string() })).nullable().optional(),
  color: z.array(z.object({ name: z.string() })).nullable().optional(),
  logistic: z
    .array(
      z.object({
        name: z.string().nullable().optional(),
        logistic_name: z.string().nullable().optional(),
        area: z.string().nullable().optional(),
      }),
    )
    .nullable()
    .optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  delivery_address: z.string().nullable().optional(),
  transportation_fee: z.union([z.number(), z.string()]).nullable().optional(),
  transaction: OrderTransactionSchema.nullable().optional(),
});

const OrdersEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.array(OrderSchema),
});

const StoreProductSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  price: z.number(),
  old_price: z.number().nullable(),
  units: z.number().int(),
  thrift: z.boolean().nullable(),
  ratings: z.array(z.object({ rating: z.number() })),
  media: z.array(z.object({ url: z.string().nullable() })),
  shop: z
    .object({
      id: z.union([z.number().int(), z.string()]),
      name: z.string(),
    })
    .nullable(),
  likes: z.array(
    z.object({
      user_id: z.union([z.number().int(), z.string()]),
      like: z.union([z.boolean(), z.number()]),
    }),
  ),
  isMakeup: z.union([z.boolean(), z.number(), z.null()]).optional(),
});

const MakeupProductSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  price: z.number(),
  status: z.string(),
  isMakeup: z.union([z.boolean(), z.number(), z.null()]).optional(),
  media: z.array(z.object({ url: z.string().nullable() })),
  offer: z.string().nullable().optional(),
  coverages: z.array(z.object({ area: z.string() })),
  state: z.object({ name: z.string() }).nullable().optional(),
  shop: z
    .object({
      id: z.union([z.number().int(), z.string()]),
      name: z.string(),
      state: z.object({ name: z.string() }).nullable().optional(),
    })
    .nullable()
    .optional(),
});

const MakeupEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.array(MakeupProductSchema),
});

const StoreDetailSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  logo: z.string().nullable(),
  primary_media: z.string().nullable(),
  description: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  views: z.number().int().nonnegative().optional(),
  user_id: z.union([z.number().int(), z.string()]).nullable().optional(),
});

const StoreFixtureSchema = z.object({
  store: StoreDetailSchema,
  products: z.array(StoreProductSchema),
  followers: z.array(
    z.object({
      id: z.union([z.number().int(), z.string()]),
      store_id: z.union([z.number().int(), z.string()]),
      user_id: z.union([z.number().int(), z.string()]),
    }),
  ),
  likes: z.array(z.object({ id: z.union([z.number().int(), z.string()]) })),
});

const RunwayProductSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  name: z.string(),
  price: z.number(),
  old_price: z.number().nullable(),
  status: z.string(),
  units: z.number().int(),
  isMakeup: z.union([z.boolean(), z.number(), z.null()]).optional(),
  thrift: z.boolean().nullable(),
  media: z.array(z.object({ url: z.string().nullable() })),
});

const RunwayCommentSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  user_id: z.union([z.number().int(), z.string()]),
  parent_id: z.union([z.number().int(), z.string()]).nullable().optional(),
  comment: z.string(),
  created_at: z.string(),
  user: z.object({
    id: z.union([z.number().int(), z.string()]),
    fname: z.string(),
    lname: z.string(),
    profilePic: z.string().nullable().optional(),
  }),
});

const RunwayVideoSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  store_id: z.union([z.number().int(), z.string()]),
  url: z.string(),
  compression_status: z.string().optional(),
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  created_at: z.string(),
  likes_count: z.number().int().nonnegative().optional(),
  comments_count: z.number().int().nonnegative().optional(),
  products: z.array(z.object({ product: RunwayProductSchema })),
  comments: z.array(RunwayCommentSchema),
  likes: z.array(z.object({ user_id: z.union([z.number().int(), z.string()]) })),
});

const RunwayEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.array(RunwayVideoSchema),
});

const NewsItemSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  excerpt: z.string().nullable(),
  image: z.string().nullable(),
  status: z.string(),
  published_at: z.string().nullable(),
  author: z.string().nullable(),
});

const NewsListEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.object({
    current_page: z.number().int(),
    last_page: z.number().int(),
    per_page: z.number().int(),
    total: z.number().int(),
    data: z.array(NewsItemSchema),
  }),
});

const NewsArticleSchema = NewsItemSchema.extend({
  content: z.string(),
});

const NewsArticleEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: NewsArticleSchema,
});

function load<T>(filename: string, schema: z.ZodType<T>): T {
  const raw = readFileSync(join(FIXTURES_DIR, filename), 'utf8');
  return schema.parse(JSON.parse(raw));
}

export const loginSuccess = load('login-success.json', LoginSuccessSchema);
export const loginInvalid = load('login-invalid.json', LoginErrorSchema);
export const loginUnverified = load('login-unverified.json', LoginErrorSchema);
export const currentUser = load('current-user.json', CurrentUserEnvelopeSchema);
export const categories = load('categories.json', CategoriesEnvelopeSchema);
export const search = load('search.json', SearchEnvelopeSchema);
export const imageSearch = load('search-image.json', ImageSearchResponseSchema);
export const home = load('home.json', HomeEnvelopeSchema);
export const banners = load('banners.json', BannerEnvelopeSchema);
export const product = load('product.json', ProductEnvelopeSchema);
export const freebie = load('freebie.json', ProductEnvelopeSchema);
export const productGallery = load(
  'product-gallery.json',
  ProductEnvelopeSchema,
);
export const cart = load('cart.json', CartEnvelopeSchema);
export const cartPopulated = load('cart-populated.json', CartEnvelopeSchema);
export const logisticStates = load(
  'logistic-states.json',
  LogisticStatesEnvelopeSchema,
);
export const areas = load('areas.json', AreasEnvelopeSchema);
export const logistics = load('logistics.json', LogisticsEnvelopeSchema);
export const paymentQuote = load('payment-quote.json', PaymentQuoteSchema);
export const orders = load('orders.json', OrdersEnvelopeSchema);
export const store = load('store.json', StoreFixtureSchema);
export const runway = load('runway.json', RunwayEnvelopeSchema);
export const makeupProducts = load('makeup.json', MakeupEnvelopeSchema);
export const news = load('news.json', NewsListEnvelopeSchema);
export const newsArticle = load('news-article.json', NewsArticleEnvelopeSchema);

export type CurrentUser = z.infer<typeof CurrentUserSchema>;
export type ProductCategory = z.infer<typeof ProductCategorySchema>;
export type ProductDetail = z.infer<typeof ProductDetailSchema>;
export type CartLine = z.infer<typeof CartLineSchema>;
export type LogisticOption = z.infer<typeof LogisticOptionSchema>;
export type PaymentQuote = z.infer<typeof PaymentQuoteSchema>;
export type Order = z.infer<typeof OrderSchema>;
export type StoreProduct = z.infer<typeof StoreProductSchema>;
export type StoreDetail = z.infer<typeof StoreDetailSchema>;
