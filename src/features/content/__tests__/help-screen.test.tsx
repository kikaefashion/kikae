import { fireEvent } from '@testing-library/react-native';

import { render, screen } from '@/test-utils/render';

import { HelpScreen } from '../help-screen';

jest.mock('expo-router', () => ({
  useCanGoBack: () => false,
  router: { replace: jest.fn(), back: jest.fn() },
}));

describe('HelpScreen', () => {
  it('renders FAQs and expands on press', async () => {
    await render(<HelpScreen />);

    const question = screen.getByRole('button', {
      name: 'How do I create an account?',
    });
    expect(question).toBeOnTheScreen();

    await fireEvent.press(question);
    expect(
      screen.getByText(/Tap 'Sign up' on the login screen/),
    ).toBeOnTheScreen();
  });

  it('offers email support', async () => {
    await render(<HelpScreen />);

    expect(
      screen.getByRole('button', { name: 'Email support' }),
    ).toBeOnTheScreen();
  });
});
