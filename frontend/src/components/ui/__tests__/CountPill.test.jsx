import { render, screen } from '@testing-library/react';
import { CountPill } from '../CountPill.jsx';

test('soft: the count on light blue, with a decorative icon', () => {
  const { container } = render(<CountPill icon="members.svg">4 members</CountPill>);
  expect(screen.getByText('4 members')).toHaveClass('bg-control-soft', 'text-count');
  expect(container.querySelector('img')).toHaveAttribute('alt', '');
});

test('plain: small grey text without a box', () => {
  render(<CountPill variant="plain">1 row</CountPill>);
  const pill = screen.getByText('1 row');
  expect(pill).toHaveClass('text-placeholder', 'text-badge');
  expect(pill).not.toHaveClass('bg-control-soft');
});

test.each([
  ['default', 'text-text'],
  ['danger', 'text-destructive'],
])('raised with tone %s', (tone, color) => {
  render(
    <CountPill variant="raised" tone={tone}>
      3 Floors
    </CountPill>,
  );
  expect(screen.getByText('3 Floors')).toHaveClass('bg-surface', 'shadow-control', color);
});

test('without an icon there is no image', () => {
  const { container } = render(<CountPill>2 members</CountPill>);
  expect(container.querySelector('img')).not.toBeInTheDocument();
});
