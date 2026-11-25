import { Link, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Image } from '@/components/ui/image';
import { Price } from '@/components/ui/price';
import { Text } from '@/components/ui/text';
import { sizes } from '@/theme/tokens';
import { formatNaira } from '@/utils/format-naira';

const CARD_ASPECT = (() => {
  const [width, height] = sizes.image.card.split(':').map(Number);
  return width / height;
})();

export interface MakeupServiceCardService {
  id: string | number;
  name: string;
  price: number;
  imageUrl: string | null;
}

export interface MakeupServiceCardProps {
  service: MakeupServiceCardService;
}

/**
 * Read-only makeup service card (stores.md §S2): name, price and the first
 * image, linking to `/product/[id]` where coverage and availability render
 * read-only. Deliberately has no cart or booking actions.
 */
export function MakeupServiceCard({ service }: MakeupServiceCardProps) {
  const priceLabel = formatNaira(service.price);
  return (
    <View style={{ flex: 1 }}>
      <Link href={`/product/${service.id}` as Href} asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${service.name}, ${priceLabel}`}
        >
          <Image
            source={service.imageUrl}
            alt={service.name}
            className="w-full rounded-lg"
            style={{ aspectRatio: CARD_ASPECT }}
          />
          <View className="gap-4 pt-8">
            <Text variant="subhead" color="fg" numberOfLines={2}>
              {service.name}
            </Text>
          </View>
        </Pressable>
      </Link>
      <View className="pt-8">
        <Price
          amount={service.price}
          emphasis
          variant="subhead"
          numberOfLines={1}
        />
      </View>
    </View>
  );
}
