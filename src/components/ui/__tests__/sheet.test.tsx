import { useState } from 'react';
import { Platform, View } from 'react-native';

import { fireEvent, render, screen, waitFor } from '@/test-utils/render';

import { Sheet } from '../sheet';

/** Mirrors the real flow: Escape → onClose → visible flips to false. */
function ToggleSheet({ onClose }: { onClose: () => void }) {
  const [visible, setVisible] = useState(true);
  return (
    <Sheet
      visible={visible}
      onClose={() => {
        onClose();
        setVisible(false);
      }}
      label="Filters"
      title="Filters"
    />
  );
}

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
  Reflect.deleteProperty(globalThis, 'document');
  Reflect.deleteProperty(globalThis, 'window');
});

describe('Sheet', () => {
  it('opens labelled with a title, content and footer, and closes via the close button', async () => {
    const onClose = jest.fn();
    await render(
      <Sheet
        visible
        onClose={onClose}
        label="Filter products"
        title="Filters"
        footer={<View />}
      >
        <View />
      </Sheet>,
    );

    expect(screen.getByLabelText('Filter products')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Filters' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('dismisses on backdrop tap', async () => {
    const onClose = jest.fn();
    await render(
      <Sheet visible onClose={onClose} label="Filters" title="Filters" />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders nothing when not visible', async () => {
    await render(
      <Sheet
        visible={false}
        onClose={jest.fn()}
        label="Filters"
        title="Filters"
      />,
    );
    expect(screen.queryByText('Filters')).toBeNull();
  });

  it('closes on Escape and returns focus to the trigger (web)', async () => {
    const onClose = jest.fn();
    const focus = jest.fn();
    const listeners: { type: string; handler: (event: KeyboardEvent) => void }[] =
      [];

    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    setGlobal('document', { activeElement: { focus } });
    setGlobal('window', {
      addEventListener: (
        type: string,
        handler: (event: KeyboardEvent) => void,
      ) => {
        listeners.push({ type, handler });
      },
      removeEventListener: jest.fn(),
    });

    await render(<ToggleSheet onClose={onClose} />);

    const keydown = listeners.filter((listener) => listener.type === 'keydown');
    expect(keydown.length).toBeGreaterThan(0);

    keydown.forEach((listener) =>
      listener.handler({
        key: 'Escape',
        preventDefault: jest.fn(),
        shiftKey: false,
      } as unknown as KeyboardEvent),
    );

    expect(onClose).toHaveBeenCalledTimes(1);

    // onClose flips `visible` to false, which re-runs the effect and restores
    // focus to the previously focused element.
    await waitFor(() => expect(focus).toHaveBeenCalledTimes(1));
  });
});
