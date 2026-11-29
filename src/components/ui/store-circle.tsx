import { Link, type Href } from 'expo-router';
import { Pressable } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Text } from '@/components/ui/text';
import { mediaUrl } from '@/utils/media-url';

export interface StoreCircleStore {
  id: string | number;
  name: string;
  primary_media: string | null;
  logo: string | null;
}

export interface StoreCircleProps {
  store: StoreCircleStore;
}

/**
 * Circular store avatar + name, matching the legacy directory card (`ShirtCircle`)
 * which showed `primary_media` (falling back to `logo`). Links to `/store/[id]`.
 */
export function StoreCircle({ store }: StoreCircleProps) {
  const imageUrl = mediaUrl(store.primary_media ?? store.logo) ?? undefined;

  return (
    <Link href={`/store/${store.id}` as Href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Store: ${store.name}`}
        className="items-center gap-8"
      >
        <Avatar
          size={96}
          name={store.name}
          imageUrl={imageUrl}
          accessibilityLabel={store.name}
        />
        <Text
          variant="subhead"
          color="fg"
          numberOfLines={2}
          className="text-center"
        >
          {store.name}
        </Text>
      </Pressable>
    </Link>
  );
}
