import { fireEvent, render, screen } from '@/test-utils/render';

import { PhoneInput } from '../phone-input';

describe('PhoneInput', () => {
  it('renders the +234 prefix and an associated label', async () => {
    await render(<PhoneInput value="" onChangeText={jest.fn()} />);

    expect(screen.getByLabelText('Phone number')).toBeOnTheScreen();
    expect(screen.getByText('+234')).toBeOnTheScreen();
  });

  it('strips non-digits', async () => {
    const onChangeText = jest.fn();
    await render(<PhoneInput value="" onChangeText={onChangeText} />);

    await fireEvent.changeText(
      screen.getByLabelText('Phone number'),
      '0811-519-030',
    );

    expect(onChangeText).toHaveBeenCalledWith('0811519030');
  });

  it('keeps a leading zero for submit-time normalization', async () => {
    const onChangeText = jest.fn();
    await render(<PhoneInput value="" onChangeText={onChangeText} />);

    await fireEvent.changeText(
      screen.getByLabelText('Phone number'),
      '08038692680',
    );

    expect(onChangeText).toHaveBeenCalledWith('08038692680');
  });

  it('shows the error message', async () => {
    await render(
      <PhoneInput value="" onChangeText={jest.fn()} error="Invalid" />,
    );

    expect(screen.getByText('Invalid')).toBeOnTheScreen();
  });
});
