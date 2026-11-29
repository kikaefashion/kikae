import { router } from 'expo-router';

import { routes } from '../routes';
import {
  clearPendingVerificationEmail,
  getPendingVerificationEmail,
} from '../verification-flow';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
}));

const mockReplace = router.replace as jest.MockedFunction<
  typeof router.replace
>;

describe('routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearPendingVerificationEmail();
  });

  it('holds the email in memory and navigates without it in the URL', () => {
    routes.verifyEmail('ada@example.com');

    expect(getPendingVerificationEmail()).toBe('ada@example.com');
    expect(mockReplace).toHaveBeenCalledWith('/verify-email');
  });
});
