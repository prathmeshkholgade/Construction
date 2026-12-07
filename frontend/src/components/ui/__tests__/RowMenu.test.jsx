import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RowMenu } from '../RowMenu.jsx';

function renderMenu(items) {
  const onSelect = { add: jest.fn(), edit: jest.fn(), remove: jest.fn() };
  render(
    <>
      <RowMenu
        label="Actions for Tower A"
        items={
          items ?? [
            { label: 'Add specification', onSelect: onSelect.add },
            { label: 'Edit', onSelect: onSelect.edit, disabled: true },
            { label: 'Delete', tone: 'danger', onSelect: onSelect.remove },
          ]
        }
      />
      <button type="button">Elsewhere</button>
    </>,
  );
  return { onSelect, button: screen.getByRole('button', { name: 'Actions for Tower A' }) };
}

test('the button says it opens a menu; opening focuses the first item', async () => {
  const { button } = renderMenu();
  expect(button).toHaveAttribute('aria-haspopup', 'menu');
  expect(button).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('menu')).toHaveAttribute('id', button.getAttribute('aria-controls'));
  expect(screen.getByRole('menuitem', { name: 'Add specification' })).toHaveFocus();
});

test('arrow keys skip disabled items and wrap; Enter chooses', async () => {
  const { button, onSelect } = renderMenu();
  await userEvent.click(button);
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('menuitem', { name: 'Add specification' })).toHaveFocus();
  await userEvent.keyboard('{ArrowUp}');
  expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
  await userEvent.keyboard('{Home}');
  expect(screen.getByRole('menuitem', { name: 'Add specification' })).toHaveFocus();
  await userEvent.keyboard('{End}{Enter}');
  expect(onSelect.remove).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  expect(button).toHaveFocus();
});

test('a disabled item cannot be chosen', async () => {
  const { button, onSelect } = renderMenu();
  await userEvent.click(button);
  expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeDisabled();
  await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
  expect(onSelect.edit).not.toHaveBeenCalled();
});

test('Escape closes it and returns to the button, without reaching a dialog around it', async () => {
  const { button } = renderMenu();
  const outside = jest.fn();
  document.addEventListener('keydown', outside);
  await userEvent.click(button);
  await userEvent.keyboard('{Escape}');
  document.removeEventListener('keydown', outside);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  expect(button).toHaveFocus();
  expect(outside).not.toHaveBeenCalled();
});

test('a click outside, the button again, Tab or scrolling closes it', async () => {
  const { button } = renderMenu();
  await userEvent.click(button);
  await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();

  await userEvent.click(button);
  await userEvent.click(button);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();

  await userEvent.click(button);
  await userEvent.keyboard('{Tab}');
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();

  await userEvent.click(button);
  fireEvent.scroll(window);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('the menu floats under the button, aligned to its right edge', async () => {
  const { button } = renderMenu();
  button.getBoundingClientRect = () => ({ top: 100, bottom: 128, left: 900, right: 928 });
  await userEvent.click(button);
  const menu = screen.getByRole('menu');
  expect(menu).toHaveClass('fixed');
  expect(menu.style.top).toBe('132px');
  expect(menu.style.right).toBe(`${window.innerWidth - 928}px`);
});

test('in a table that scrolls sideways the menu stays open: focusing the item does not scroll', async () => {
  // jsdom never scrolls on focus. Act like a browser that does: focus() without preventScroll
  // scrolls the container around the element, which fires a scroll event (any scroll closes it).
  const focus = HTMLElement.prototype.focus;
  const spy = jest.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (options) {
    focus.call(this, options);
    if (!options?.preventScroll) {
      const scroller = this.closest('[data-scroller]');
      if (scroller) fireEvent.scroll(scroller);
    }
  });
  try {
    render(
      <div data-scroller className="overflow-x-auto">
        <RowMenu label="Actions for Tower A" items={[{ label: 'Edit', onSelect: jest.fn() }]} />
      </div>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Tower A' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    expect(spy).toHaveBeenCalledWith({ preventScroll: true });
  } finally {
    spy.mockRestore();
  }
});
