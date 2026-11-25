import { Platform } from 'react-native';

import type { CurrentUser } from '@/api/endpoints/current-user';
import { render, screen } from '@/test-utils/render';

import {
  isStoreOwnerByStoreId,
  resolveActiveTab,
  STORE_TABS,
  StoreTabs,
  visibleStoreTabs,
  type StoreTab,
} from '../store-tabs';

function owner(storeId: string | number | null): Pick<CurrentUser, 'usertype'> {
  return { usertype: { id: 1, store_id: storeId } };
}

const FLAGS_OFF = { storeRunwayEnabled: false, vendorToolsEnabled: false };
const FLAGS_ON = { storeRunwayEnabled: true, vendorToolsEnabled: true };
const CUSTOMER_TABS = visibleStoreTabs(STORE_TABS, FLAGS_OFF, false);

describe('isStoreOwnerByStoreId', () => {
  it('matches string and number store ids as strings', () => {
    expect(isStoreOwnerByStoreId(owner('store-1'), 'store-1')).toBe(true);
    expect(isStoreOwnerByStoreId(owner(7), 7)).toBe(true);
    expect(isStoreOwnerByStoreId(owner('7'), 7)).toBe(true);
    expect(isStoreOwnerByStoreId(owner(7), '7')).toBe(true);
  });

  it('is false for a signed-out user and mismatched or null stores', () => {
    expect(isStoreOwnerByStoreId(null, 'store-1')).toBe(false);
    expect(isStoreOwnerByStoreId(undefined, 'store-1')).toBe(false);
    expect(isStoreOwnerByStoreId(owner('store-1'), 'store-2')).toBe(false);
    expect(isStoreOwnerByStoreId(owner(null), 'store-1')).toBe(false);
    expect(isStoreOwnerByStoreId(owner('store-1'), null)).toBe(false);
  });
});

describe('visibleStoreTabs', () => {
  it('hides flagged and owner-only tabs for a signed-out user', () => {
    expect(visibleStoreTabs(STORE_TABS, FLAGS_OFF, false).map((t) => t.id)).toEqual(
      ['products', 'makeup'],
    );
  });

  it('shows the runway tab when its flag is on', () => {
    expect(visibleStoreTabs(STORE_TABS, FLAGS_ON, false).map((t) => t.id)).toEqual(
      ['products', 'makeup', 'runway'],
    );
  });

  it('shows owner tabs only to the owner with the flag on', () => {
    expect(visibleStoreTabs(STORE_TABS, FLAGS_ON, true).map((t) => t.id)).toEqual(
      ['products', 'makeup', 'runway', 'dashboard', 'orders', 'banks'],
    );
  });
});

describe('resolveActiveTab', () => {
  it('defaults to products and ignores invalid values', () => {
    expect(resolveActiveTab(undefined, CUSTOMER_TABS).id).toBe('products');
    expect(resolveActiveTab('bogus', CUSTOMER_TABS).id).toBe('products');
    expect(resolveActiveTab('', CUSTOMER_TABS).id).toBe('products');
  });

  it('resolves a valid param', () => {
    expect(resolveActiveTab('makeup', CUSTOMER_TABS).id).toBe('makeup');
  });
});

describe('StoreTabs', () => {
  it('renders a tablist with selected state', async () => {
    await render(
      <StoreTabs tabs={CUSTOMER_TABS} activeId="products" onSelect={jest.fn()} />,
    );

    expect(
      screen.getByLabelText('Store sections').props.accessibilityRole,
    ).toBe('tablist');
    expect(
      screen.getByRole('tab', { name: 'Products' }).props.accessibilityState,
    ).toMatchObject({ selected: true });
    expect(
      screen.getByRole('tab', { name: 'Makeup' }).props.accessibilityState,
    ).toMatchObject({ selected: false });
  });

  it('hides the strip when fewer than two tabs are visible', async () => {
    const single: StoreTab[] = [{ id: 'products', label: 'Products', param: 'products' }];
    await render(<StoreTabs tabs={single} activeId="products" onSelect={jest.fn()} />);

    expect(screen.queryByRole('tab')).toBeNull();
  });
});

describe('StoreTabs keyboard navigation (web)', () => {
  const originalOS = Platform.OS;

  function setGlobal(name: string, value: unknown): void {
    Object.defineProperty(globalThis, name, {
      value,
      configurable: true,
      writable: true,
    });
  }

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', {
      value: originalOS,
      configurable: true,
    });
    Reflect.deleteProperty(globalThis, 'window');
  });

  it('moves to the next tab on ArrowRight', async () => {
    const onSelect = jest.fn();
    const listeners: { type: string; handler: (event: KeyboardEvent) => void }[] =
      [];

    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    setGlobal('window', {
      addEventListener: (
        type: string,
        handler: (event: KeyboardEvent) => void,
      ) => {
        listeners.push({ type, handler });
      },
      removeEventListener: jest.fn(),
    });

    const { unmount } = await render(
      <StoreTabs tabs={CUSTOMER_TABS} activeId="products" onSelect={onSelect} />,
    );

    const keydown = listeners.filter((listener) => listener.type === 'keydown');
    expect(keydown.length).toBeGreaterThan(0);

    keydown.forEach((listener) =>
      listener.handler({
        key: 'ArrowRight',
        preventDefault: jest.fn(),
      } as unknown as KeyboardEvent),
    );

    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'makeup' }),
    );

    // Unmount while the `window` mock is still in place so the effect cleanup
    // and QueryClient teardown never touch a deleted global.
    unmount();
  });
});
