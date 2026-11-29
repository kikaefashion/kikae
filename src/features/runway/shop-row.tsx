import { Link, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { RunwayVideo } from '@/api/endpoints/runway';
import { Image } from '@/components/ui/image';
import { Price } from '@/components/ui/price';
import { Text } from '@/components/ui/text';
import { mediaUrl } from '@/utils/media-url';

import { dedupeById } from './selectors';

/** "Shop the look" row of tagged products, each linking to `/product/[id]`. */
export function ShopRow({ products }: { products: RunwayVideo['products'] }) {
  // A product can be tagged twice on the same video; dedupe so each Link has a unique key.
  const unique = dedupeById(products, ({ product }) => product.id);
  if (unique.length === 0) return null;

  return (
    <View className="gap-8">
      <Text variant="subhead" color="on-scrim" weight="medium">
        Shop the look
      </Text>
      <View className="flex-row gap-8">
        {unique.map(({ product }) => {
          const image = mediaUrl(product.media[0]?.url ?? null);
          return (
            <Link
              key={String(product.id)}
              href={`/product/${product.id}` as Href}
              asChild
            >
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${product.name}, ${product.price}`}
                className="w-80 rounded-md border border-line bg-surface-overlay p-8"
              >
                <Image
                  source={image}
                  alt={product.name}
                  contentFit="cover"
                  className="h-64 w-full rounded-sm"
                />
                <Text
                  variant="caption"
                  color="fg"
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                  className="pt-4"
                >
                  {product.name}
                </Text>
                <Price amount={product.price} variant="caption" numberOfLines={1} />
              </Pressable>
            </Link>
          );
        })}
      </View>
    </View>
  );
}

