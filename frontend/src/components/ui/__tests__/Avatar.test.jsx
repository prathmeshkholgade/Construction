import { render, screen } from '@testing-library/react';
import { AVATAR_TONES, Avatar, toneForName } from '../Avatar.jsx';

test('shows the initials of the first two words, hidden from screen readers', () => {
  render(<Avatar name="ABC Construction Ltd" tone="navy" />);
  const avatar = screen.getByText('AC');
  expect(avatar).toHaveAttribute('aria-hidden', 'true');
  expect(avatar).toHaveClass('bg-primary-strong');
});

test.each([
  ['square', 'size-8', 'rounded-xs'],
  ['round', 'size-9', 'rounded-xl'],
])('shape %s', (shape, size, corners) => {
  render(<Avatar name="Rahul Sharma" shape={shape} tone="sky" />);
  expect(screen.getByText('RS')).toHaveClass(size, corners);
});

test('a photo replaces the initials', () => {
  const { container } = render(<Avatar name="Rahul Sharma" photoUrl="blob:photo" />);
  expect(container.querySelector('img')).toHaveAttribute('src', 'blob:photo');
  expect(screen.queryByText('RS')).not.toBeInTheDocument();
});

test('without a tone the name picks one, always the same for the same name', () => {
  expect(Object.keys(AVATAR_TONES)).toContain(toneForName('Design Studio'));
  expect(toneForName('Design Studio')).toBe(toneForName('Design Studio'));
  render(<Avatar name="Design Studio" />);
  expect(screen.getByText('DS')).toHaveClass(
    ...AVATAR_TONES[toneForName('Design Studio')].split(' '),
  );
});

test('an empty name gives an empty avatar without failing', () => {
  expect(toneForName(undefined)).toBe('navy');
  const { container } = render(<Avatar />);
  expect(container.firstChild).toHaveTextContent('');
});
