import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { SearchInput } from '../SearchInput.jsx';

function Search(props) {
  const [value, setValue] = useState('');
  return (
    <>
      <SearchInput label="Search structure" value={value} onChange={setValue} {...props} />
      <p>Typed: {value}</p>
    </>
  );
}

test('is a search box named by its label that reports what is typed', async () => {
  render(<Search placeholder="Search structure..." />);
  const box = screen.getByRole('searchbox', { name: 'Search structure' });
  expect(box).toHaveAttribute('placeholder', 'Search structure...');
  await userEvent.type(box, 'Tower');
  expect(screen.getByText('Typed: Tower')).toBeInTheDocument();
});

test('without shortcutKey there is no key hint', () => {
  const { container } = render(<Search />);
  expect(container.querySelector('kbd')).not.toBeInTheDocument();
});

test.each([{ ctrlKey: true }, { metaKey: true }])(
  'with shortcutKey, the key (%o) focuses the box and the hint is shown',
  (modifier) => {
    const { container } = render(<Search shortcutKey="f" />);
    const box = screen.getByRole('searchbox', { name: 'Search structure' });
    expect(container.querySelector('kbd')).toHaveTextContent(/F$/);
    const event = fireEvent.keyDown(window, { key: 'f', ...modifier });
    expect(box).toHaveFocus();
    expect(event).toBe(false); // the browser's own find is not opened
  },
);

test('other keys do not move the focus', () => {
  render(<Search shortcutKey="f" />);
  fireEvent.keyDown(window, { key: 'f' });
  fireEvent.keyDown(window, { key: 'g', ctrlKey: true });
  expect(screen.getByRole('searchbox')).not.toHaveFocus();
});
