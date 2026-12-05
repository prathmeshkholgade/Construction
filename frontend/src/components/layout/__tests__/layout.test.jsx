import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthLayout } from '../AuthLayout.jsx';
import { OnboardingSteps } from '../OnboardingSteps.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { TopBar } from '../TopBar.jsx';

test('the split layout shows the page and the text of the brand panel', () => {
  render(
    <AuthLayout brandDescription="Brand text">
      <h1>Page</h1>
    </AuthLayout>,
  );
  expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { name: 'Page' }));
  expect(screen.getByText('Brand text')).toBeInTheDocument();
});

test('the "X" of the top bar logs out, also with the keyboard', async () => {
  renderWithProviders(<TopBar />);
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'Log out' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('dialog', { name: 'Log out?' })).toBeInTheDocument();
});

test('the top bar shows the photo when there is one', () => {
  const { container } = renderWithProviders(<TopBar photoUrl="blob:photo" />);
  expect(container.querySelector('img[src="blob:photo"]')).toBeInTheDocument();
});

test.each([
  [3, 2, 'Personal Profile'],
  [4, 3, 'Organization Setup'],
])('step %i is the current one and the %i before it are done', (current, done, name) => {
  render(<OnboardingSteps current={current} />);
  const steps = screen.getAllByRole('listitem');
  expect(steps).toHaveLength(4);
  expect(screen.getAllByAltText('Done:')).toHaveLength(done);
  expect(steps.filter((step) => step.hasAttribute('aria-current'))).toEqual([steps[current - 1]]);
  expect(steps[current - 1]).toHaveTextContent(name);
});
