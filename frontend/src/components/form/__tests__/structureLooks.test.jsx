import { generateStructureSchema } from '@construction/shared';
import { render, screen } from '@testing-library/react';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { FormInput, FormLook, FormSelect } from '../index.js';

// The two looks of the project-structure module and the `aside` of FormSelect (PSTR-009).
function renderLook(look, fields) {
  function TestForm() {
    const form = useAppForm({
      schema: generateStructureSchema,
      defaultValues: { parentId: null, levels: [{ prefix: 'FL', numberFormat: 'two_digit' }] },
    });
    return <FormLook value={look}>{fields(form.control)}</FormLook>;
  }
  render(<TestForm />);
}

const options = [
  { value: 'two_digit', label: '01, 02, 03…' },
  { value: 'letters', label: 'A, B, C…' },
];

test('FormSelect shows its aside in the label row, like FormInput', () => {
  renderLook('auth', (control) => (
    <FormSelect
      name="levels.0.numberFormat"
      control={control}
      label="Number format"
      options={options}
      aside={<button type="button">About Number format</button>}
    />
  ));
  const select = screen.getByLabelText('Number format');
  expect(select).toHaveValue('two_digit');
  expect(select).not.toHaveAttribute('aside');
  const labelRow = screen.getByText('Number format').closest('label').parentElement.parentElement;
  expect(labelRow).toContainElement(screen.getByRole('button', { name: 'About Number format' }));
});

test('structureGenerate: 36 px filled fields, small capitals, help right after the label', () => {
  renderLook('structureGenerate', (control) => (
    <>
      <FormInput
        name="levels.0.prefix"
        control={control}
        label="Prefix"
        aside={<button type="button">About Prefix</button>}
      />
      <FormSelect
        name="levels.0.numberFormat"
        control={control}
        label="Number format"
        options={options}
      />
    </>
  ));
  const input = screen.getByLabelText('Prefix');
  expect(input).toHaveClass('h-9', 'bg-control-soft', 'text-action', 'font-semibold');
  expect(screen.getByText('Prefix')).toHaveClass('text-field-caps', 'uppercase');
  // The label does not take the free width, so the help sits next to it.
  const field = input.closest('.flex-col');
  expect(field.className).toContain('[&>div:first-child]:justify-start');
  expect(field.className).toContain('[&>div:first-child>div:first-child]:flex-none');
  expect(screen.getByLabelText('Number format')).toHaveClass('h-9', 'bg-control-soft');
  // No required star or "Optional" in this look.
  expect(screen.queryByText('*')).not.toBeInTheDocument();
});

test('structureRow: 40 px bordered fields whose label is only for screen readers', () => {
  renderLook('structureRow', (control) => (
    <FormInput name="levels.0.prefix" control={control} label="Specification name 1" />
  ));
  const input = screen.getByLabelText('Specification name 1');
  expect(input).toHaveClass('h-10', 'border', 'border-tint-strong', 'bg-surface', 'text-action');
  expect(input.closest('.flex-col').className).toContain('[&>div:first-child]:sr-only');
});
