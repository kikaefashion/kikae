import { useEffect, useRef } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from 'react-native';
import { clsx } from 'tailwind-variants';

import type { CurrentUser } from '@/api/endpoints/current-user';
import { focusRing, TOUCH_TARGET } from '@/components/ui/constants';
import { Text } from '@/components/ui/text';
import type { Capabilities } from '@/config/capabilities';

export type StoreTabId =
  | 'products'
  | 'makeup'
  | 'runway'
  | 'dashboard'
  | 'orders'
  | 'banks';

export type StoreTabFlag = 'storeRunwayEnabled' | 'vendorToolsEnabled';

export interface StoreTab {
  /** Stable identifier. */
  id: StoreTabId;
  /** Display label. */
  label: string;
  /** URL query param value for `?tab=…`. */
  param: string;
  /** Capability flag gating the tab; hidden while false. */
  flag?: StoreTabFlag;
  /** Owner-only visibility (usertype.store_id === viewed store id). */
  ownerOnly?: boolean;
}

export const STORE_TABS: readonly StoreTab[] = [
  { id: 'products', label: 'Products', param: 'products' },
  { id: 'makeup', label: 'Makeup', param: 'makeup' },
  { id: 'runway', label: 'Runway', param: 'runway', flag: 'storeRunwayEnabled' },
  {
    id: 'dashboard',
    label: 'Dashboard',
    param: 'dashboard',
    flag: 'vendorToolsEnabled',
    ownerOnly: true,
  },
  {
    id: 'orders',
    label: 'Orders',
    param: 'orders',
    flag: 'vendorToolsEnabled',
    ownerOnly: true,
  },
  {
    id: 'banks',
    label: 'Banks',
    param: 'banks',
    flag: 'vendorToolsEnabled',
    ownerOnly: true,
  },
];

/**
 * Owner rule: a tab with owner-only visibility renders only when the current
 * user's `usertype.store_id` equals the viewed store id (compared as strings).
 * UX only — server-side authorization is the real protection.
 */
export function isStoreOwnerByStoreId(
  user: Pick<CurrentUser, 'usertype'> | null | undefined,
  storeId: string | number | null | undefined,
): boolean {
  if (user == null || storeId == null) return false;
  const owned = user.usertype?.store_id;
  if (owned == null) return false;
  return String(owned) === String(storeId);
}

/** Filters the registry to tabs whose flag and visibility rule pass. */
export function visibleStoreTabs(
  tabs: readonly StoreTab[],
  flags: Pick<Capabilities, StoreTabFlag>,
  isOwner: boolean,
): StoreTab[] {
  return tabs.filter((tab) => {
    if (tab.flag && !flags[tab.flag]) return false;
    if (tab.ownerOnly && !isOwner) return false;
    return true;
  });
}

/** Resolves the active tab from the `?tab=` param (products by default). */
export function resolveActiveTab(
  param: string | undefined,
  tabs: readonly StoreTab[],
): StoreTab {
  return tabs.find((tab) => tab.param === param) ?? tabs[0] ?? STORE_TABS[0];
}

export interface StoreTabsProps {
  tabs: readonly StoreTab[];
  activeId: StoreTabId;
  onSelect: (tab: StoreTab) => void;
}

/**
 * Segmented store tab strip (components.md §3): a `role="tablist"` of `tab`
 * children with 44px targets, two-tone focus ring, horizontal scroll on phone
 * with the active tab scrolled into view, and left/right arrow keys on web.
 * Hidden when fewer than two tabs are visible.
 */
export function StoreTabs({ tabs, activeId, onSelect }: StoreTabsProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef(new Map<string, number>());

  useEffect(() => {
    const offset = offsets.current.get(activeId);
    if (offset == null) return;
    scrollRef.current?.scrollTo({ x: Math.max(0, offset - 16), animated: true });
  }, [activeId, tabs.length]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const handler = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const index = tabs.findIndex((tab) => tab.id === activeId);
      if (index < 0) return;
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const next = tabs[(index + delta + tabs.length) % tabs.length];
      event.preventDefault();
      onSelect(next);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [tabs, activeId, onSelect]);

  if (tabs.length <= 1) return null;

  return (
    <View accessibilityRole="tablist" accessibilityLabel="Store sections">
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {tabs.map((tab) => {
          const selected = tab.id === activeId;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected }}
              onPress={() => onSelect(tab)}
              onLayout={(event: LayoutChangeEvent) => {
                offsets.current.set(tab.id, event.nativeEvent.layout.x);
              }}
              className={clsx(
                'items-center justify-center rounded-full border px-16',
                selected ? 'border-primary bg-primary' : 'border-line bg-surface',
                focusRing,
              )}
              style={({ pressed }) => [
                { minHeight: TOUCH_TARGET, minWidth: TOUCH_TARGET },
                pressed ? { opacity: 0.7 } : null,
              ]}
            >
              <Text
                variant="callout"
                color={selected ? 'on-primary' : 'fg'}
                maxFontSizeMultiplier={1.3}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
