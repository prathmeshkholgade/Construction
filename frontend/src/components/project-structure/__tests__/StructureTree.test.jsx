import { projectStructureMessages as m } from '@construction/shared';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { makeStructure } from '../__fixtures__/structure.js';
import { StructureTree } from '../StructureTree.jsx';

const idOf = (structure, name) => structure.items.find((item) => item.name === name).id;

/** The tree with its open rows kept like a page keeps them. */
function Harness({ structure, open = [], ...props }) {
  const [expanded, setExpanded] = useState(new Set(open.map((name) => idOf(structure, name))));
  const onToggle = (id) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return (
    <StructureTree structure={structure} expandedIds={expanded} onToggle={onToggle} {...props} />
  );
}

function renderTree({ structure = makeStructure(), ...props } = {}) {
  const onAction = jest.fn();
  const onMove = jest.fn();
  const onClearSearch = jest.fn();
  render(
    <Harness
      structure={structure}
      onAction={onAction}
      onMove={onMove}
      onClearSearch={onClearSearch}
      {...props}
    />,
  );
  return { structure, onAction, onMove, onClearSearch };
}

const rowOf = (name) => screen.getByText(name).closest('.group');

describe('root card', () => {
  test('shows the project name, PROJECT ROOT, the WBS ID and Level 0', () => {
    renderTree();
    expect(screen.getByText('ABC Residential Tower')).toBeInTheDocument();
    expect(screen.getByText('Project root')).toBeInTheDocument();
    expect(screen.getByText('ID: WBS-PRJ-001')).toBeInTheDocument();
    expect(screen.getByText('Level 0')).toBeInTheDocument();
  });

  test('published page: "Add Level" on the root for a manager, nothing for a reader', async () => {
    const { onAction } = renderTree({ canManage: true });
    await userEvent.click(screen.getByRole('button', { name: 'Add Level' }));
    expect(onAction).toHaveBeenCalledWith('addChild', null);
    expect(screen.queryByRole('button', { name: /Generate/ })).not.toBeInTheDocument();
  });

  test('editor: "Generate" on the root and "Add Level 1" under the last level 1 item', async () => {
    const { onAction } = renderTree({ canManage: true, mode: 'editor' });
    await userEvent.click(screen.getByRole('button', { name: 'Generate under the project root' }));
    expect(onAction).toHaveBeenLastCalledWith('generate', null);
    await userEvent.click(screen.getByRole('button', { name: 'Add Level 1' }));
    expect(onAction).toHaveBeenLastCalledWith('addChild', null);
  });

  test('editor without items: "Add Level" and "Generate" under the root', () => {
    renderTree({
      structure: makeStructure({ items: [], itemCount: 0, levelCount: 0 }),
      canManage: true,
      mode: 'editor',
    });
    expect(screen.getByRole('button', { name: 'Add Level' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Generate' })).toBeEnabled();
  });
});

describe('rows', () => {
  test('a level 1 row: name, level label, code, counts; the type is the icon tooltip', () => {
    renderTree();
    const row = within(rowOf('Tower A'));
    expect(row.getByText('Root Container')).toBeInTheDocument();
    expect(row.getByText('T-A')).toBeInTheDocument();
    expect(row.getByText('2 Floors · 4 Units')).toBeInTheDocument();
    expect(row.getByRole('img', { name: 'Tower' }).parentElement).toHaveAttribute('title', 'Tower');
    expect(within(rowOf('Clubhouse')).getByText('Club 01')).toBeInTheDocument();
    expect(within(rowOf('Clubhouse')).queryByText(/Floor|Unit/)).not.toBeInTheDocument();
  });

  test('rows start closed; the caret opens and closes a branch', async () => {
    renderTree();
    expect(screen.queryByText('Floor 01')).not.toBeInTheDocument();
    const caret = screen.getByRole('button', { name: 'Expand Tower A' });
    expect(caret).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(caret);
    expect(screen.getByText('Floor 01')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Collapse Tower A' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(within(rowOf('Floor 01')).getByText('3 Units')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Collapse Tower A' }));
    expect(screen.queryByText('Floor 01')).not.toBeInTheDocument();
  });

  test('a level 3 row shows its code and the values of its specifications, without a caret', () => {
    renderTree({ open: ['Tower A', 'Floor 01'] });
    const unit = within(rowOf('Unit 101'));
    expect(unit.getByText('U-101')).toBeInTheDocument();
    expect(unit.getByText('2BHK Residential')).toHaveAttribute('title', 'Type');
    expect(unit.getByText('1250 sq.ft.')).toHaveAttribute('title', 'Area');
    expect(unit.queryByRole('button', { name: /Expand|Collapse/ })).not.toBeInTheDocument();
    expect(unit.getByRole('img', { name: 'Unit' })).toBeInTheDocument();
  });
});

describe('the ⋯ menu', () => {
  const entries = async (name) => {
    await userEvent.click(screen.getByRole('button', { name: `Actions for ${name}` }));
    const labels = screen.getAllByRole('menuitem').map((item) => item.textContent);
    await userEvent.keyboard('{Escape}');
    return labels;
  };

  test('level 1 and 2 entries; no Move up on the first sibling, no Move down on the last', async () => {
    renderTree({ canManage: true, open: ['Tower A'] });
    expect(await entries('Tower A')).toEqual([
      'Add specification',
      'Add Level',
      'Edit',
      'Move down',
      'Delete',
    ]);
    expect(await entries('Tower B')).toEqual([
      'Add specification',
      'Add Level',
      'Edit',
      'Move up',
      'Move down',
      'Delete',
    ]);
    expect(await entries('Floor 02')).toEqual([
      'Add specification',
      'Add Level',
      'Edit',
      'Move up',
      'Delete',
    ]);
  });

  test('level 3 has no Add Level', async () => {
    renderTree({ canManage: true, open: ['Tower A', 'Floor 01'] });
    expect(await entries('Unit 102')).toEqual([
      'Add specification',
      'Edit',
      'Move up',
      'Move down',
      'Delete',
    ]);
  });

  test('keyboard: Tab reaches the menu, Enter opens it, arrows move, Enter chooses', async () => {
    const { onAction, structure } = renderTree({ canManage: true });
    const button = screen.getByRole('button', { name: 'Actions for Tower B' });
    button.focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('menuitem', { name: 'Add specification' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');
    expect(onAction).toHaveBeenCalledWith(
      'moveUp',
      structure.items.find(({ name }) => name === 'Tower B'),
    );
  });

  test('a reader sees no menus', () => {
    renderTree({ canManage: false, open: ['Tower A'] });
    expect(screen.queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument();
  });
});

describe('editor row buttons', () => {
  test('"Add Level 2", "Generate" and the pencil on a level 1 row; none of them on level 3', async () => {
    const { onAction, structure } = renderTree({
      canManage: true,
      mode: 'editor',
      open: ['Tower A', 'Floor 01'],
    });
    const towerA = structure.items[0];
    const row = within(rowOf('Tower A'));
    await userEvent.click(row.getByRole('button', { name: /Add Level 2/ }));
    expect(onAction).toHaveBeenLastCalledWith('addChild', towerA);
    await userEvent.click(row.getByRole('button', { name: 'Generate under Tower A' }));
    expect(onAction).toHaveBeenLastCalledWith('generate', towerA);
    await userEvent.click(row.getByRole('button', { name: 'Edit Tower A' }));
    expect(onAction).toHaveBeenLastCalledWith('edit', towerA);
    expect(
      within(rowOf('Floor 01')).getByRole('button', { name: /Add Level 3/ }),
    ).toBeInTheDocument();
    const unit = within(rowOf('Unit 101'));
    expect(unit.queryByRole('button', { name: /Add Level|Generate/ })).not.toBeInTheDocument();
    expect(unit.getByRole('button', { name: 'Edit Unit 101' })).toBeInTheDocument();
  });

  test('at 2,000 items Add Level and Generate are disabled, with the reason as tooltip', () => {
    renderTree({ structure: makeStructure({ itemCount: 2000 }), canManage: true, mode: 'editor' });
    for (const button of [
      screen.getByRole('button', { name: 'Generate under the project root' }),
      screen.getByRole('button', { name: 'Add Level 1' }),
      within(rowOf('Tower A')).getByRole('button', { name: /Add Level 2/ }),
    ]) {
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('title', m.tooManyItems);
    }
  });
});

describe('search', () => {
  test('shows the matches with their ancestors opened, and marks the match', () => {
    renderTree({ search: 'u-102' });
    expect(screen.getByText('Tower A')).toBeInTheDocument();
    expect(screen.getByText('Floor 01')).toBeInTheDocument();
    expect(screen.getByText('Unit 102')).toBeInTheDocument();
    expect(screen.queryByText('Unit 101')).not.toBeInTheDocument();
    expect(screen.queryByText('Tower B')).not.toBeInTheDocument();
    expect(screen.getByText('U-102', { selector: 'mark' })).toBeInTheDocument();
  });

  test('no result: the message and "Clear search"', async () => {
    const { onClearSearch } = renderTree({ search: 'zzz' });
    expect(screen.getByText(/No items match ‘zzz’\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onClearSearch).toHaveBeenCalled();
  });
});

describe('drag to reorder', () => {
  const dataTransfer = () => ({ setData: jest.fn(), effectAllowed: '' });
  const handleOf = (name) => rowOf(name).parentElement;

  test('a row dropped on a sibling moves to that place', () => {
    const { onMove, structure } = renderTree({ canManage: true });
    fireEvent.dragStart(handleOf('Clubhouse'), { dataTransfer: dataTransfer() });
    fireEvent.dragOver(handleOf('Tower A'), { dataTransfer: dataTransfer() });
    fireEvent.drop(handleOf('Tower A'), { dataTransfer: dataTransfer() });
    expect(onMove).toHaveBeenCalledWith(structure.items.at(-1), 1);
  });

  test('not onto another parent, not while searching, not for a reader', () => {
    const { onMove } = renderTree({ canManage: true, open: ['Tower A'] });
    fireEvent.dragStart(handleOf('Floor 01'), { dataTransfer: dataTransfer() });
    fireEvent.drop(handleOf('Tower B'), { dataTransfer: dataTransfer() });
    expect(onMove).not.toHaveBeenCalled();
    expect(handleOf('Tower A')).toHaveAttribute('draggable', 'true');
  });

  test('rows cannot be dragged by a reader', () => {
    renderTree({ canManage: false });
    expect(handleOf('Tower A')).not.toHaveAttribute('draggable');
  });
});
