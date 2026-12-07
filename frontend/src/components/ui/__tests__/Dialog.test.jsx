import { createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from '../ConfirmDialog.jsx';
import { Dialog } from '../Dialog.jsx';

/** Escape on a modal dialog: the browser sends "cancel" (jsdom does not). */
const pressEscape = (dialog) =>
  fireEvent(dialog, createEvent('cancel', dialog, { cancelable: true }));

function renderDialog(props = {}) {
  const handlers = { onConfirm: jest.fn(), onCancel: jest.fn() };
  render(
    <Dialog
      title="Add Milestone"
      description="Define a major project gate."
      confirmLabel="Add Milestone"
      {...handlers}
      {...props}
    >
      <p>Body</p>
    </Dialog>,
  );
  return {
    ...handlers,
    dialog: screen.getByRole('dialog', { name: props.title ?? 'Add Milestone' }),
  };
}

test('is a modal dialog named by its title and described by its text', () => {
  const { dialog } = renderDialog();
  expect(dialog).toHaveAttribute('open');
  expect(dialog).toHaveAccessibleDescription('Define a major project gate.');
  expect(within(dialog).getByText('Body')).toBeVisible();
});

test('confirm, Cancel, the X and Escape call their handlers', async () => {
  const { dialog, onConfirm, onCancel } = renderDialog();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Milestone' }));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
  pressEscape(dialog);
  expect(onCancel).toHaveBeenCalledTimes(3);
});

test('while loading nothing closes it and the confirm button is busy', async () => {
  const { dialog, onConfirm, onCancel } = renderDialog({ isLoading: true });
  const confirm = within(dialog).getByRole('button', { name: 'Add Milestone' });
  expect(confirm).toBeDisabled();
  expect(confirm).toHaveAttribute('aria-busy', 'true');
  expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled();
  expect(within(dialog).getByRole('button', { name: 'Close' })).toBeDisabled();
  pressEscape(dialog);
  expect(onCancel).not.toHaveBeenCalled();
  expect(onConfirm).not.toHaveBeenCalled();
});

test('an error about the whole action is shown as an alert', () => {
  renderDialog({ error: 'The milestone could not be saved.' });
  expect(screen.getByRole('alert')).toHaveTextContent('The milestone could not be saved.');
});

test('with formId the confirm button submits the form in the body', async () => {
  const onSubmit = jest.fn((event) => event.preventDefault());
  const onConfirm = jest.fn();
  render(
    <Dialog
      title="Add Level"
      confirmLabel="Add Level"
      formId="add-level"
      onConfirm={onConfirm}
      onCancel={jest.fn()}
    >
      <form id="add-level" onSubmit={onSubmit} />
    </Dialog>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Add Level' }));
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onConfirm).not.toHaveBeenCalled();
});

test('without confirmLabel there are no footer buttons, only the X', () => {
  const { dialog } = renderDialog({ confirmLabel: undefined, title: 'Structure Generated' });
  expect(within(dialog).getAllByRole('button')).toEqual([
    within(dialog).getByRole('button', { name: 'Close' }),
  ]);
});

test('a disabled confirm button cannot be used', async () => {
  const { dialog, onConfirm } = renderDialog({ isConfirmDisabled: true });
  const confirm = within(dialog).getByRole('button', { name: 'Add Milestone' });
  expect(confirm).toBeDisabled();
  await userEvent.click(confirm);
  expect(onConfirm).not.toHaveBeenCalled();
});

test('the danger tone shows its icon and a red confirm button', async () => {
  const { container } = render(
    <Dialog
      tone="danger"
      size="small"
      icon="delete.svg"
      title="Delete item?"
      description="You are about to delete 'Tower A'."
      confirmLabel="Delete"
      onConfirm={jest.fn()}
      onCancel={jest.fn()}
    >
      <p>This item has no items below it.</p>
    </Dialog>,
  );
  const dialog = screen.getByRole('dialog', { name: 'Delete item?' });
  expect(dialog).toHaveAccessibleDescription("You are about to delete 'Tower A'.");
  expect(dialog).toHaveClass('max-w-dialog-sm');
  expect(container.querySelector('img[src="delete.svg"]')).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Delete' })).toHaveClass('bg-destructive');
});

test('ConfirmDialog still works on the shared dialog frame', async () => {
  const onCancel = jest.fn();
  render(
    <ConfirmDialog
      title="Log out?"
      confirmLabel="Log out"
      onConfirm={jest.fn()}
      onCancel={onCancel}
    >
      You will need your email and password to sign in again.
    </ConfirmDialog>,
  );
  const dialog = screen.getByRole('dialog', { name: 'Log out?' });
  expect(dialog).toHaveAccessibleDescription(
    'You will need your email and password to sign in again.',
  );
  pressEscape(dialog);
  expect(onCancel).toHaveBeenCalledTimes(1);
});
