import { render, screen } from '@/test-utils/render';

import { SettingsScreen } from '../settings-screen';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useCanGoBack: () => false,
  router: { replace: jest.fn(), back: jest.fn() },
}));

describe('SettingsScreen', () => {
  it('renders the playback radio group', async () => {
    await render(<SettingsScreen />);
    expect(screen.getByText('Playback')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Always' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Wi-Fi only' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Never' })).toBeOnTheScreen();
  });
});
