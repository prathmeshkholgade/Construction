import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { EmptyState } from '../EmptyState.jsx';

test('shows the title, the text and the action', async () => {
  const onAction = jest.fn();
  render(
    <EmptyState
      icon="building.svg"
      title="No Organizations Added"
      description="Add organizations that will participate in this project."
      actionLabel="Add Organization"
      onAction={onAction}
    />,
  );
  expect(screen.getByRole('heading', { level: 3, name: 'No Organizations Added' })).toBeVisible();
  expect(
    screen.getByText('Add organizations that will participate in this project.'),
  ).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Add Organization' }));
  expect(onAction).toHaveBeenCalledTimes(1);
});

test('the action can be a link', () => {
  render(
    <MemoryRouter>
      <EmptyState title="No projects" actionLabel="Create Project" actionTo="/projects/new" />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: 'Create Project' })).toHaveAttribute(
    'href',
    '/projects/new',
  );
});

test('without an action (for example no permission to add) there is no button', () => {
  render(<EmptyState title="No Milestones Added" actionLabel="Add Milestone" headingLevel={2} />);
  expect(screen.getByRole('heading', { level: 2, name: 'No Milestones Added' })).toBeVisible();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
