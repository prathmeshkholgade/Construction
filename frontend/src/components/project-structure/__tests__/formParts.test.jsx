import {
  createStructureItemSchema,
  generateStructureSchema,
  projectStructureMessages as m,
} from '@construction/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { GenerateLevelCard, previewCodes } from '../GenerateLevelCard.jsx';
import { SpecificationRows } from '../SpecificationRows.jsx';

const level = (values) => ({
  itemType: 'Floor',
  quantity: 3,
  prefix: 'FL',
  numberFormat: 'two_digit',
  startAt: 1,
  ...values,
});

function GenerateForm({ levels, onSubmit = () => {} }) {
  const form = useAppForm({
    schema: generateStructureSchema,
    defaultValues: { parentId: null, levels },
  });
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {levels.map((_, index) => (
        <GenerateLevelCard
          key={index}
          control={form.control}
          index={index}
          level={index + 1}
          onRemove={index > 0 ? () => {} : undefined}
        />
      ))}
      <button type="submit">Generate Structure</button>
    </form>
  );
}

describe('GenerateLevelCard', () => {
  test.each([
    [level(), 'FL-01 · FL-02 · FL-03'],
    [level({ quantity: 6, startAt: 0 }), 'FL-00 · FL-01 · FL-02 · FL-03 · …'],
    [level({ numberFormat: 'letters', startAt: 'y', quantity: 3 }), 'FL-Y · FL-Z · FL-AA'],
    [level({ prefix: ' ' }), null],
    [level({ quantity: 0 }), null],
    [level({ startAt: '' }), null],
    [level({ numberFormat: 'letters', startAt: '1' }), null],
  ])('preview of %o is %s', (values, expected) => {
    expect(previewCodes(values)).toBe(expected);
  });

  test('labels, role, help texts and the live preview', async () => {
    render(<GenerateForm levels={[level(), level({ itemType: 'Unit', prefix: 'U' })]} />);
    const first = within(screen.getByRole('region', { name: 'Level 1' }));
    expect(first.getByText('Level 1')).toBeInTheDocument();
    expect(first.getByText('Root Container')).toBeInTheDocument();
    expect(first.getByLabelText('Item type')).toHaveValue('Floor');
    expect(first.getByLabelText('Number format')).toHaveValue('two_digit');
    expect(first.getByRole('button', { name: 'About Item type' })).toHaveAccessibleDescription(
      m.generateHelp.itemType,
    );
    expect(first.getByRole('button', { name: 'About Starting point' })).toHaveAccessibleDescription(
      m.generateHelp.startAt,
    );
    expect(first.getByText('FL-01 · FL-02 · FL-03')).toBeInTheDocument();
    expect(first.queryByRole('button', { name: /Remove level/ })).not.toBeInTheDocument();

    await userEvent.clear(first.getByLabelText('Prefix'));
    await userEvent.type(first.getByLabelText('Prefix'), 'F');
    expect(first.getByText('F-01 · F-02 · F-03')).toBeInTheDocument();

    const second = within(screen.getByRole('region', { name: 'Level 2' }));
    expect(second.getByText('Sub-Container')).toBeInTheDocument();
    expect(second.getByRole('button', { name: 'Remove level 2' })).toBeInTheDocument();
  });

  test('the help text shows on keyboard focus of the ⓘ', async () => {
    render(<GenerateForm levels={[level()]} />);
    await userEvent.tab(); // About Item type
    expect(screen.getByRole('button', { name: 'About Item type' })).toHaveFocus();
    expect(screen.getAllByRole('tooltip')[0]).toHaveTextContent(m.generateHelp.itemType);
  });

  test('every field shows its shared message under it', async () => {
    const onSubmit = jest.fn();
    render(
      <GenerateForm
        levels={[level({ itemType: 'a'.repeat(55), quantity: 101, prefix: '', startAt: 10000 })]}
        onSubmit={onSubmit}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Generate Structure' }));
    expect(await screen.findByText(m.itemType.generateMax)).toBeInTheDocument();
    expect(screen.getByText(m.quantity.invalid)).toBeInTheDocument();
    expect(screen.getByText(m.prefix.required)).toBeInTheDocument();
    expect(screen.getByText(m.startAt.number)).toBeInTheDocument();
    expect(screen.getByLabelText('Item type')).toHaveAccessibleDescription(m.itemType.generateMax);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

function SpecificationForm({ specifications, onSubmit = () => {} }) {
  const form = useAppForm({
    schema: createStructureItemSchema,
    defaultValues: {
      parentId: null,
      itemType: 'Unit',
      name: 'Unit 101',
      code: 'U-101',
      specifications,
    },
  });
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <SpecificationRows control={form.control} />
      <button type="submit">Save</button>
    </form>
  );
}

describe('SpecificationRows', () => {
  test('numbered rows with their count; rows are added and removed', async () => {
    render(<SpecificationForm specifications={[{ name: 'Total Area', value: '10,000 sq.ft.' }]} />);
    expect(screen.getByText('1 row')).toBeInTheDocument();
    expect(screen.getByLabelText('Specification name 1')).toHaveValue('Total Area');
    expect(screen.getByLabelText('Value 1')).toHaveValue('10,000 sq.ft.');

    await userEvent.click(screen.getByRole('button', { name: 'Add Another Specification' }));
    expect(screen.getByText('2 rows')).toBeInTheDocument();
    expect(screen.getByLabelText('Specification name 2')).toHaveValue('');

    await userEvent.click(screen.getByRole('button', { name: 'Remove specification 1' }));
    expect(screen.getByText('1 row')).toBeInTheDocument();
    expect(screen.getByLabelText('Specification name 1')).toHaveValue('');
  });

  test('without rows only "Add Specification" is shown', () => {
    render(<SpecificationForm specifications={[]} />);
    expect(screen.queryByText('Specification Name')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Specification' })).toBeEnabled();
  });

  test('20 rows at most', () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({ name: `Spec ${i + 1}`, value: 'x' }));
    render(<SpecificationForm specifications={rows} />);
    expect(screen.getByText('20 rows')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Another Specification' })).toBeDisabled();
  });

  test('the shared messages show under the row they belong to', async () => {
    render(
      <SpecificationForm
        specifications={[
          { name: 'Área', value: 'x' },
          { name: 'AREA', value: '' },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(m.specificationName.taken)).toBeInTheDocument();
    expect(screen.getByLabelText('Specification name 2')).toHaveAccessibleDescription(
      m.specificationName.taken,
    );
    expect(screen.getByLabelText('Value 2')).toHaveAccessibleDescription(
      m.specificationValue.required,
    );
    expect(screen.getByLabelText('Specification name 1')).not.toHaveAccessibleDescription();
  });
});
