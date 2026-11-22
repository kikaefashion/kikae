import { fireEvent, render, screen } from '@/test-utils/render';

import { PayWebViewScreen } from '../pay-webview-screen';

const mockReplace = jest.fn();
let mockParams: Record<string, string | string[]> = {};

jest.mock('expo-router', () => ({
  router: {
    replace: (href: unknown) => mockReplace(href),
    push: jest.fn(),
    back: jest.fn(),
  },
  useLocalSearchParams: () => mockParams,
  useCanGoBack: () => false,
}));

jest.mock('react-native-webview', () => {
  const { View } = jest.requireActual('react-native');
  return { WebView: () => <View /> };
});

describe('PayWebViewScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
  });

  it('leaving the payment makes no network call', async () => {
    mockParams = {
      url: 'https://checkout.paystack.com/token',
      reference: 'TX-1',
      callbackUrl: 'https://www.kikae.com.ng/payment',
    };
    const fetchSpy = jest.spyOn(globalThis, 'fetch');

    await render(<PayWebViewScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Cancel payment' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Leave payment' }));

    expect(mockReplace).toHaveBeenCalledWith(
      '/payment?reference=TX-1&cancelled=1',
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
