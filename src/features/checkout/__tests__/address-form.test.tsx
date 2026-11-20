import { fireEvent, render, screen, waitFor } from '@/test-utils/render';

import { AddressForm } from '../address-form';

const states = [
  { id: 25, name: 'Lagos' },
  { id: 12, name: 'Edo' },
];

describe('AddressForm', () => {
  it('shows inline validation errors for required fields', async () => {
    const onSubmit = jest.fn();
    await render(
      <AddressForm
        states={states}
        address={null}
        submitting={false}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Add address' }));

    expect(await screen.findByText('First name is required')).toBeOnTheScreen();
    expect(screen.getByText('Last name is required')).toBeOnTheScreen();
    expect(
      screen.getByText('Enter a valid Nigerian phone number'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Address is required')).toBeOnTheScreen();
    expect(screen.getByText('City is required')).toBeOnTheScreen();
    expect(screen.getByText('Select a state')).toBeOnTheScreen();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('normalizes the phone to the legacy outbound format on submit', async () => {
    const onSubmit = jest.fn();
    await render(
      <AddressForm
        states={states}
        address={null}
        submitting={false}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );

    await fireEvent.changeText(screen.getByLabelText('First name'), 'Test');
    await fireEvent.changeText(screen.getByLabelText('Last name'), 'User');
    await fireEvent.changeText(screen.getByLabelText('Phone number'), '09038692680');
    await fireEvent.changeText(screen.getByLabelText('Address'), '1 Example Street');
    await fireEvent.changeText(screen.getByLabelText('City'), 'Ikeja');

    await fireEvent.press(screen.getByRole('button', { name: 'State' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Lagos' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Add address' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ phone: '234,9038692680', stateId: 25 }),
    );
  });
});
