import { fireEvent, render, screen } from '@/test-utils/render';

import { OtpInput } from '../otp-input';

describe('OtpInput', () => {
  it('accepts digits and caps at six', async () => {
    const onChange = jest.fn();
    await render(<OtpInput value="" onChange={onChange} />);

    await fireEvent.changeText(
      screen.getByLabelText('Verification code'),
      '1234567',
    );

    expect(onChange).toHaveBeenCalledWith('123456');
  });

  it('strips non-digits and supports pasting a full code', async () => {
    const onChange = jest.fn();
    await render(<OtpInput value="" onChange={onChange} />);

    await fireEvent.changeText(
      screen.getByLabelText('Verification code'),
      '12a3b4',
    );

    expect(onChange).toHaveBeenCalledWith('1234');
  });

  it('renders a grouped label and six visible cells', async () => {
    await render(<OtpInput value="123456" onChange={jest.fn()} />);

    expect(screen.getByLabelText('Verification code')).toBeOnTheScreen();
    expect(screen.getByText('1')).toBeOnTheScreen();
    expect(screen.getByText('6')).toBeOnTheScreen();
  });

  it('shows the error message', async () => {
    await render(<OtpInput value="" onChange={jest.fn()} error="Wrong code" />);

    expect(screen.getByText('Wrong code')).toBeOnTheScreen();
  });
});
