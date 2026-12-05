import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { Alert } from '../Alert.jsx';
import { Button } from '../Button.jsx';

test('a button does not submit a form unless it is asked to', async () => {
  const onClick = jest.fn();
  render(<Button onClick={onClick}>Save</Button>);
  const button = screen.getByRole('button', { name: 'Save' });
  expect(button).toHaveAttribute('type', 'button');
  await userEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
});

test('a loading button is disabled, keeps its name and cannot be used twice', async () => {
  const onClick = jest.fn();
  render(
    <Button isLoading onClick={onClick}>
      Save
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Save' });
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute('aria-busy', 'true');
  await userEvent.click(button);
  expect(onClick).not.toHaveBeenCalled();
});

test('a button with "to" is a link', () => {
  render(
    <MemoryRouter>
      <Button to="/login">Back</Button>
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/login');
});

test.each([
  [undefined, 'alert'],
  ['success', 'status'],
  ['info', 'status'],
])('an alert with the tone %s is read out as %s', (tone, role) => {
  render(<Alert tone={tone}>Message</Alert>);
  expect(screen.getByRole(role)).toHaveTextContent('Message');
});
