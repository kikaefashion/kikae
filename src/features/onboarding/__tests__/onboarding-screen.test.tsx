import type { ReactNode } from 'react';

import { fireEvent, render, screen, waitFor } from '@/test-utils/render';

import { markOnboardingSeen } from '../onboarding-store';
import { OnboardingScreen } from '../onboarding-screen';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

jest.mock('../onboarding-store', () => ({
  markOnboardingSeen: jest.fn().mockResolvedValue(undefined),
}));

const mockMarkOnboardingSeen = markOnboardingSeen as jest.MockedFunction<
  typeof markOnboardingSeen
>;

describe('OnboardingScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the first slide with Skip and Next', async () => {
    await render(<OnboardingScreen />);

    expect(
      screen.getByRole('header', { name: 'Discover your style' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Skip' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next' })).toBeOnTheScreen();
  });

  it('advances through the four slides to Start Shopping', async () => {
    await render(<OnboardingScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Next' }));

    expect(
      screen.getByRole('header', { name: 'Ready to shop?' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Start Shopping' }),
    ).toBeOnTheScreen();
  });

  it('marks seen and goes home when skipped', async () => {
    await render(<OnboardingScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    expect(mockMarkOnboardingSeen).toHaveBeenCalledTimes(1);
  });

  it('marks seen and goes home on Start Shopping', async () => {
    await render(<OnboardingScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Start Shopping' }),
    );

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    expect(mockMarkOnboardingSeen).toHaveBeenCalledTimes(1);
  });
});
