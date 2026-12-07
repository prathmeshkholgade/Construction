import { render, screen } from '@testing-library/react';
import { Badge } from '../Badge.jsx';

test('status: a dot hidden from screen readers and the text, in the tone of the status', () => {
  const { container } = render(<Badge tone="planning">PLANNING</Badge>);
  const badge = screen.getByText('PLANNING');
  expect(badge).toHaveClass('bg-status-planning-soft', 'text-status-planning');
  expect(container.querySelector('[aria-hidden="true"]')).toHaveClass('bg-status-planning-dot');
});

test.each([
  ['progress', 'bg-status-progress-soft'],
  ['hold', 'bg-status-hold-soft'],
  ['closed', 'bg-status-closed-soft'],
  ['warm', 'bg-control-soft'],
])('status tone %s', (tone, background) => {
  render(<Badge tone={tone}>Label</Badge>);
  expect(screen.getByText('Label')).toHaveClass(background);
});

test.each([
  ['success', 'bg-success-soft', 'text-success', 'bg-success'],
  ['danger', 'bg-danger-soft', 'text-danger', 'bg-danger'],
])('status tone %s: soft box, text and dot from the tokens', (tone, background, text, dot) => {
  const { container } = render(<Badge tone={tone}>DONE</Badge>);
  expect(screen.getByText('DONE')).toHaveClass(background, text);
  expect(container.querySelector('[aria-hidden="true"]')).toHaveClass(dot);
});

test('status is the default variant and progress the default tone', () => {
  render(<Badge>ACTIVE</Badge>);
  expect(screen.getByText('ACTIVE')).toHaveClass('bg-status-progress-soft');
});

test.each([
  ['navy', 'bg-secondary'],
  ['peach', 'bg-peach'],
  ['sky', 'bg-tint'],
])('type tone %s has no dot', (tone, background) => {
  const { container } = render(
    <Badge variant="type" tone={tone}>
      Contractor
    </Badge>,
  );
  expect(screen.getByText('Contractor')).toHaveClass(background, 'text-badge');
  expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument();
});

test('code shows an ID in the code style', () => {
  render(<Badge variant="code">PRJ-001</Badge>);
  expect(screen.getByText('PRJ-001')).toHaveClass('bg-tint', 'text-code', 'text-code-ink');
});
