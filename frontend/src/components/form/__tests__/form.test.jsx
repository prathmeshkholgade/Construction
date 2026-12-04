import { ERROR_CODES, validateSchema } from '@construction/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Joi from 'joi';
import { useState } from 'react';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';
import { FormInput, FormSelect, FormTextarea } from '../index.js';

const schema = Joi.object({
  title: Joi.string().required().messages({ '*': 'Title message' }),
  kind: Joi.string().valid('a').required().messages({ '*': 'Kind message' }),
  notes: Joi.string().max(3).allow('').messages({ '*': 'Notes message' }),
});

function TestForm({ onSubmit }) {
  const form = useAppForm({ schema, defaultValues: { title: '', kind: '', notes: '' } });
  const [alert, setAlert] = useState(null);
  const submit = async (values) => {
    const error = await onSubmit(values);
    if (error) setAlert(applyServerErrors(error, form));
  };
  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate>
      <FormInput name="title" control={form.control} label="Title" />
      <FormSelect
        name="kind"
        control={form.control}
        label="Kind"
        placeholder="Choose"
        options={[{ value: 'a', label: 'Type A' }]}
      />
      <FormTextarea name="notes" control={form.control} label="Notes" />
      {alert && <div data-testid="form-alert">{alert}</div>}
      <button type="submit">Save</button>
    </form>
  );
}

const fillAndSave = async () => {
  await userEvent.type(screen.getByLabelText('Title'), 'Wall');
  await userEvent.selectOptions(screen.getByLabelText('Kind'), 'a');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
};

test('shows the same messages as the API for the same invalid input', async () => {
  const onSubmit = jest.fn();
  render(<TestForm onSubmit={onSubmit} />);
  await userEvent.type(screen.getByLabelText('Notes'), 'long');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));

  const { fields } = validateSchema(schema, { title: '', kind: '', notes: 'long' });
  expect(await screen.findByText(fields.title[0])).toBeInTheDocument();
  expect(screen.getByLabelText('Title')).toHaveAccessibleDescription(fields.title[0]);
  expect(screen.getByLabelText('Kind')).toHaveAccessibleDescription(fields.kind[0]);
  expect(screen.getByLabelText('Notes')).toHaveAccessibleDescription(fields.notes[0]);
  expect(screen.getByLabelText('Title')).toBeInvalid();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('submits valid values', async () => {
  const onSubmit = jest.fn();
  render(<TestForm onSubmit={onSubmit} />);
  await fillAndSave();
  expect(onSubmit).toHaveBeenCalledWith({ title: 'Wall', kind: 'a', notes: '' });
});

test('puts API field errors on the right field with the exact message', async () => {
  const { code, message } = ERROR_CODES.VALIDATION_ERROR;
  const error = { code, message, fields: { title: ['Title is already used'] } };
  render(<TestForm onSubmit={async () => error} />);
  await fillAndSave();
  expect(await screen.findByText('Title is already used')).toBeInTheDocument();
  expect(screen.getByLabelText('Title')).toHaveAccessibleDescription('Title is already used');
  expect(screen.queryByTestId('form-alert')).not.toBeInTheDocument();
});

test.each([
  ['an error without fields', null, ERROR_CODES.CONFLICT.message],
  ['an error on a field the form does not have', { other: ['Other message'] }, 'Other message'],
])('shows %s in the form alert', async (_name, fields, expected) => {
  const { code, message } = ERROR_CODES.CONFLICT;
  render(<TestForm onSubmit={async () => ({ code, message, fields })} />);
  await fillAndSave();
  expect(await screen.findByTestId('form-alert')).toHaveTextContent(expected);
});
