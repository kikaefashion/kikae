import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { Text } from '@/components/ui/text';

import { markOnboardingSeen } from './onboarding-store';

const SLIDES = [
  {
    id: 1,
    title: 'Discover your style',
    text: 'Browse runway, makeup and thrift from Nigerian vendors.',
  },
  {
    id: 2,
    title: 'Shop with ease',
    text: 'Add to cart, save favourites and check out securely.',
  },
  {
    id: 3,
    title: 'Follow your favourites',
    text: 'Follow stores and never miss a new drop.',
  },
  {
    id: 4,
    title: 'Ready to shop?',
    text: 'Everything you need, all in one place.',
  },
];

export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);

  const last = index === SLIDES.length - 1;
  const slide = SLIDES[index];

  const finish = async () => {
    await markOnboardingSeen();
    router.replace('/' as Href);
  };

  const next = () => {
    if (last) {
      void finish();
      return;
    }
    setIndex((value) => value + 1);
  };

  return (
    <View
      className="flex-1 bg-canvas px-24"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <View className="items-end py-8">
        <Pressable
          accessibilityRole="button"
          onPress={() => void finish()}
          style={{
            minHeight: TOUCH_TARGET,
            justifyContent: 'center',
          }}
        >
          <Text
            variant="callout"
            color="fg"
            weight="medium"
            className="underline"
          >
            Skip
          </Text>
        </Pressable>
      </View>

      <View className="flex-1 items-center justify-center gap-16 px-8">
        <Text
          variant="title-1"
          color="fg"
          accessibilityRole="header"
          className="text-center"
        >
          {slide.title}
        </Text>
        <Text variant="callout" color="fg-muted" className="text-center">
          {slide.text}
        </Text>
      </View>

      <View className="flex-row items-center justify-center gap-8 py-16">
        {SLIDES.map((item, dotIndex) => (
          <View
            key={item.id}
            className={
              dotIndex === index
                ? 'h-8 w-24 rounded-full bg-primary'
                : 'h-8 w-8 rounded-full bg-line'
            }
          />
        ))}
      </View>

      <View className="py-16">
        <Button size="lg" onPress={next}>
          {last ? 'Start Shopping' : 'Next'}
        </Button>
      </View>
    </View>
  );
}
