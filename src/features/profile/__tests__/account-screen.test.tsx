import { render, screen, fireEvent } from '@/test-utils/render';
import { endSession, persistSession } from '@/session/session-store';

import { AccountScreen } from '../account/account-screen';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useCanGoBack: () => false,
  Redirect: () => null,
}));

jest.mock('@/session/token-storage', () => ({
  tokenStorage: {
    getToken: jest.fn().mockResolvedValue(null),
    setToken: jest.fn().mockResolvedValue(undefined),
    removeToken: jest.fn().mockResolvedValue(undefined),
    getUserId: jest.fn().mockResolvedValue(null),
    setUserId: jest.fn().mockResolvedValue(undefined),
    removeUserId: jest.fn().mockResolvedValue(undefined),
  },
}));

beforeEach(async () => {
  jest.clearAllMocks();
  await endSession();
  await persistSession({ token: 't', userId: 1 });
});

describe('AccountScreen', () => {
  it('renders the populated account form with read-only email', async () => {
    await render(<AccountScreen />);

    expect(await screen.findByDisplayValue('Ada')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('ada@example.com')).toBeOnTheScreen();
    expect(screen.getByLabelText('Last name')).toBeOnTheScreen();
    expect(screen.getByLabelText('Phone number')).toBeOnTheScreen();
    expect(screen.getByLabelText('Date of birth')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('shows the unsaved-changes dialog when leaving with edits', async () => {
    await render(<AccountScreen />);
    await screen.findByDisplayValue('Ada');

    await fireEvent.changeText(screen.getByLabelText('First name'), 'Adaeze');
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByText('Discard changes?')).toBeOnTheScreen();
    expect(screen.getByText('Keep editing')).toBeOnTheScreen();
  });
});
