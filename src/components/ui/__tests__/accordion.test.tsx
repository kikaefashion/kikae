import { fireEvent } from '@testing-library/react-native';

import { render, screen } from '@/test-utils/render';

import { Accordion } from '../accordion';

const SECTIONS = [
  { question: 'How do I create an account?', answer: 'Sign up.' },
  { question: 'How do I reset my password?', answer: 'Use forgot password.' },
];

describe('Accordion', () => {
  it('renders questions as buttons and toggles aria-expanded', async () => {
    await render(<Accordion sections={SECTIONS} />);

    const first = screen.getByRole('button', {
      name: 'How do I create an account?',
    });
    expect(first.props.accessibilityRole).toBe('button');
    expect(first.props.accessibilityState).toEqual({ expanded: false });

    await fireEvent.press(first);
    expect(screen.getByText('Sign up.')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'How do I create an account?' }).props
        .accessibilityState,
    ).toEqual({ expanded: true });
  });

  it('keeps only one section open at a time', async () => {
    await render(<Accordion sections={SECTIONS} />);

    await fireEvent.press(
      screen.getByRole('button', { name: 'How do I create an account?' }),
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'How do I reset my password?' }),
    );

    expect(screen.queryByText('Sign up.')).toBeNull();
    expect(screen.getByText('Use forgot password.')).toBeOnTheScreen();
  });
});
