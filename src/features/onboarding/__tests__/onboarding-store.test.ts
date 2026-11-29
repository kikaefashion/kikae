import { onboardingStorage } from '../onboarding-storage';
import {
  hasSeenOnboarding,
  markOnboardingSeen,
  restoreOnboarding,
} from '../onboarding-store';

jest.mock('../onboarding-storage', () => ({
  onboardingStorage: { getSeen: jest.fn(), setSeen: jest.fn() },
}));

const mockGetSeen = onboardingStorage.getSeen as jest.Mock;
const mockSetSeen = onboardingStorage.setSeen as jest.Mock;

describe('onboarding store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('restores the seen flag from storage', async () => {
    mockGetSeen.mockResolvedValue(true);

    await restoreOnboarding();

    expect(hasSeenOnboarding()).toBe(true);
  });

  it('defaults to not seen when storage is empty', async () => {
    mockGetSeen.mockResolvedValue(false);

    await restoreOnboarding();

    expect(hasSeenOnboarding()).toBe(false);
  });

  it('marks seen and persists a boolean flag', async () => {
    await markOnboardingSeen();

    expect(hasSeenOnboarding()).toBe(true);
    expect(mockSetSeen).toHaveBeenCalledTimes(1);
  });

  it('still marks seen in memory when persistence fails', async () => {
    mockSetSeen.mockRejectedValue(new Error('storage unavailable'));

    await markOnboardingSeen();

    expect(hasSeenOnboarding()).toBe(true);
  });
});
