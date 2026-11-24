import { useState } from 'react';

import { fireEvent, render, screen } from '@/test-utils/render';

import { SearchBar } from '../search-bar';

function Harness({
  onDebouncedChange,
  onSubmit,
}: {
  onDebouncedChange: (text: string) => void;
  onSubmit?: () => void;
}) {
  const [value, setValue] = useState('');
  return (
    <SearchBar
      value={value}
      onChangeText={setValue}
      onDebouncedChange={onDebouncedChange}
      onSubmit={onSubmit}
    />
  );
}

describe('SearchBar', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('debounces the change callback by 300ms', async () => {
    const onDebouncedChange = jest.fn();
    await render(<Harness onDebouncedChange={onDebouncedChange} />);

    // Flush the initial empty-value debounce so it never counts.
    jest.advanceTimersByTime(300);
    onDebouncedChange.mockClear();

    await fireEvent.changeText(screen.getByLabelText('Search'), 'ho');
    expect(onDebouncedChange).not.toHaveBeenCalled();

    jest.advanceTimersByTime(299);
    expect(onDebouncedChange).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(onDebouncedChange).toHaveBeenCalledWith('ho');
  });

  it('shows a clear button only when there is text and clears on press', async () => {
    const onDebouncedChange = jest.fn();
    await render(<Harness onDebouncedChange={onDebouncedChange} />);
    jest.advanceTimersByTime(300);
    onDebouncedChange.mockClear();

    expect(
      screen.queryByRole('button', { name: 'Clear' }),
    ).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Search'), 'hoodie');
    const clear = screen.getByRole('button', { name: 'Clear' });
    await fireEvent.press(clear);

    // Clearing empties the input, so the clear button disappears again.
    expect(
      screen.queryByRole('button', { name: 'Clear' }),
    ).toBeNull();
  });

  it('submits on the search key', async () => {
    const onDebouncedChange = jest.fn();
    const onSubmit = jest.fn();
    await render(
      <Harness onDebouncedChange={onDebouncedChange} onSubmit={onSubmit} />,
    );

    await fireEvent(screen.getByLabelText('Search'), 'submitEditing');
    expect(onSubmit).toHaveBeenCalled();
  });
});
