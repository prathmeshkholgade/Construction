import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Badge } from '../Badge.jsx';
import { DataTableCard } from '../DataTableCard.jsx';
import { EmptyState } from '../EmptyState.jsx';

const ROWS = [
  { id: 1, name: 'ABC Construction', type: 'Contractor', email: 'rahul@abc.test' },
  { id: 2, name: 'Design Studio', type: 'Consultant', email: 'priya@ds.test' },
];
const COLUMNS = [
  { key: 'name', header: 'Organization' },
  {
    key: 'type',
    header: 'Contract type',
    render: (row) => <Badge variant="type">{row.type}</Badge>,
  },
  { key: 'email', header: 'Official email' },
];

function renderTable(props = {}) {
  const edit = jest.fn();
  const remove = jest.fn();
  render(
    <DataTableCard
      title="Organizations"
      description="2 assigned partner entities"
      actions={<button type="button">+ Add Organization</button>}
      columns={COLUMNS}
      rows={ROWS}
      rowMenu={(row) => ({
        label: `Actions for ${row.name}`,
        items: [
          { label: 'Edit', onSelect: () => edit(row.id) },
          { label: 'Delete', tone: 'danger', onSelect: () => remove(row.id) },
        ],
      })}
      {...props}
    />,
  );
  return { edit, remove };
}

test('shows the title, the actions and one row per item with the column headers', () => {
  renderTable();
  expect(screen.getByRole('heading', { level: 2, name: 'Organizations' })).toBeVisible();
  expect(screen.getByText('2 assigned partner entities')).toBeVisible();
  expect(screen.getByRole('button', { name: '+ Add Organization' })).toBeVisible();
  const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent);
  expect(headers).toEqual(['Organization', 'Contract type', 'Official email', 'Actions']);
  const rows = screen.getAllByRole('row').slice(1);
  expect(rows).toHaveLength(2);
  expect(within(rows[0]).getByText('ABC Construction')).toBeVisible();
  expect(within(rows[1]).getByText('Consultant')).toHaveClass('text-badge');
});

test('the ⋮ menu of a row runs the chosen action for that row', async () => {
  const { edit, remove } = renderTable();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Design Studio' }));
  const menu = screen.getByRole('menu', { name: 'Actions for Design Studio' });
  expect(within(menu).getByRole('menuitem', { name: 'Delete' })).toHaveClass('text-destructive');
  await userEvent.click(within(menu).getByRole('menuitem', { name: 'Edit' }));
  expect(edit).toHaveBeenCalledWith(2);
  expect(remove).not.toHaveBeenCalled();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('without rowMenu there is no Actions column', () => {
  renderTable({ rowMenu: undefined });
  expect(screen.queryByRole('columnheader', { name: 'Actions' })).not.toBeInTheDocument();
});

test('a row whose rowMenu returns null has no ⋮ button', () => {
  renderTable({
    rowMenu: (row) =>
      row.id === 1
        ? { label: 'Actions for ABC Construction', items: [{ label: 'Edit', onSelect() {} }] }
        : null,
  });
  expect(screen.getAllByRole('button', { name: /^Actions for/ })).toHaveLength(1);
});

test('no rows: the empty state instead of the table', () => {
  renderTable({
    rows: [],
    emptyState: <EmptyState title="No Organizations Added" />,
  });
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'No Organizations Added' })).toBeVisible();
});

test('loading shows a status instead of the table', () => {
  renderTable({ isLoading: true });
  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

test('an error shows "Could not load" and Try again', async () => {
  const onRetry = jest.fn();
  renderTable({ error: { message: 'Something went wrong.' }, onRetry });
  expect(screen.getByRole('alert')).toHaveTextContent('Could not load. Something went wrong.');
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test('a footer line under the table', () => {
  renderTable({ footer: 'Showing 2 milestones' });
  expect(screen.getByText('Showing 2 milestones')).toBeVisible();
});
