import { authMessages, createProjectSchema, signUpSchema } from '@construction/shared';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useAppForm } from '../../../hooks/useAppForm.js';
import {
  FormCheckbox,
  FormDate,
  FormInput,
  FormLook,
  FormMoney,
  FormPassword,
  FormPhone,
  FormSelect,
  FormTextarea,
} from '../index.js';

/** Renders fields in a form. The result gives the current values and lets a test set errors. */
function renderFields(defaultValues, fields, { schema = signUpSchema, look = 'auth' } = {}) {
  const form = {};
  function TestForm() {
    Object.assign(form, useAppForm({ schema, defaultValues }));
    return <FormLook value={look}>{fields(form.control)}</FormLook>;
  }
  render(<TestForm />);
  return form;
}

test('the password is hidden until the eye button is used, also with the keyboard', async () => {
  const form = renderFields({ password: '' }, (control) => (
    <FormPassword name="password" control={control} label="Password" autoComplete="new-password" />
  ));
  const input = screen.getByLabelText('Password');
  expect(input).toHaveAttribute('type', 'password');
  expect(input).toHaveAttribute('autocomplete', 'new-password');
  await userEvent.type(input, 'Secret 1');
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'Show password' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(input).toHaveAttribute('type', 'text');
  await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(input).toHaveAttribute('type', 'password');
  expect(form.getValues('password')).toBe('Secret 1');
});

describe('phone', () => {
  const renderPhone = (phoneCountry) =>
    renderFields({ phoneCountry, phoneNumber: '' }, (control) => (
      <FormPhone
        countryName="phoneCountry"
        numberName="phoneNumber"
        control={control}
        label="Phone number"
      />
    ));

  test('shows the chosen code in short, and full names in the list', async () => {
    const form = renderPhone('IN');
    expect(screen.getByText('+91 (IN)')).toBeInTheDocument();
    const country = screen.getByLabelText('Phone number: country code');
    await userEvent.selectOptions(country, 'United States (+1)');
    await userEvent.type(screen.getByLabelText('Phone number'), '(555) 019-2834');
    expect(screen.getByText('+1 (US)')).toBeInTheDocument();
    expect(form.getValues()).toMatchObject({
      phoneCountry: 'US',
      phoneNumber: '(555) 019-2834',
    });
  });

  test('shows the errors of both fields and marks only the wrong ones', async () => {
    const form = renderPhone('IN');
    const country = screen.getByLabelText('Phone number: country code');
    const number = screen.getByLabelText('Phone number');
    act(() => form.setError('phoneNumber', { message: 'Number message' }));
    expect(number).toBeInvalid();
    expect(country).toBeValid();
    expect(number).toHaveAccessibleDescription('Number message');

    const countryMessage = authMessages.phoneCountry.invalid;
    act(() => form.setError('phoneCountry', { message: countryMessage }));
    expect(country).toBeInvalid();
    expect(screen.getByRole('alert')).toHaveTextContent(`${countryMessage}. Number message`);
  });
});

test('a date is shown as "01 Oct 2026" until the field is used, and stays YYYY-MM-DD', async () => {
  const form = renderFields(
    { startDate: '2026-10-01' },
    (control) => <FormDate name="startDate" control={control} label="Start Date" icon="icon.svg" />,
    { schema: createProjectSchema },
  );
  const input = screen.getByLabelText('Start Date');
  expect(screen.getByText('01 Oct 2026')).toBeInTheDocument();
  await userEvent.click(input);
  expect(screen.queryByText('01 Oct 2026')).not.toBeInTheDocument();
  await userEvent.clear(input);
  await userEvent.type(input, '2028-09-30');
  await userEvent.tab();
  expect(screen.getByText('30 Sep 2028')).toBeInTheDocument();
  expect(form.getValues('startDate')).toBe('2028-09-30');
});

describe('money', () => {
  const renderMoney = (value) =>
    renderFields(
      { value },
      (control) => <FormMoney name="value" control={control} label="Project Value" />,
      { schema: createProjectSchema },
    );

  test('groups the digits only while the field is not in use', async () => {
    const form = renderMoney('');
    const input = screen.getByLabelText('Project Value');
    await userEvent.type(input, '250000000.50');
    expect(input).toHaveValue('250000000.50');
    await userEvent.tab();
    expect(input).toHaveValue('25,00,00,000.50');
    expect(form.getValues('value')).toBe('250000000.50');
  });

  test('selects the whole amount on focus, so typing replaces it', () => {
    renderMoney('250000000');
    const input = screen.getByLabelText('Project Value');
    act(() => input.focus());
    expect(input).toHaveValue('250000000');
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 9]);
  });

  test('accepts a pasted amount with signs, and keeps wrong text for the error', async () => {
    const form = renderMoney('');
    const input = screen.getByLabelText('Project Value');
    await userEvent.click(input);
    await userEvent.paste('₹ 25,00,000');
    expect(form.getValues('value')).toBe('2500000');
    await userEvent.clear(input);
    await userEvent.type(input, 'abc');
    await userEvent.tab();
    expect(input).toHaveValue('abc');
  });
});

test('the text area counts characters and does not cut the text', async () => {
  const form = renderFields(
    { description: 'ab' },
    (control) => (
      <FormTextarea
        name="description"
        control={control}
        label="Description"
        optional
        maxCharacters={3}
      />
    ),
    { schema: createProjectSchema, look: 'project' },
  );
  expect(screen.getByText('2 / 3 characters')).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Description'), 'cd');
  expect(screen.getByText('4 / 3 characters')).toBeInTheDocument();
  expect(form.getValues('description')).toBe('abcd');
});

describe('date looks', () => {
  const renderDate = (props, startDate = '') =>
    renderFields(
      { startDate },
      (control) => (
        <FormDate
          name="startDate"
          control={control}
          label="Start Date"
          icon="icon.svg"
          {...props}
        />
      ),
      { schema: createProjectSchema },
    );

  test('by default the icon is at the left and an empty date shows no text', () => {
    renderDate({});
    const input = screen.getByLabelText('Start Date');
    expect(input).toHaveClass('pl-11');
    expect(input).not.toHaveClass('pr-10', 'text-transparent!');
    expect(input.parentElement.querySelector('img').parentElement).toHaveClass('left-0', 'w-11');
    expect(screen.queryByText('DD MMM YYYY')).not.toBeInTheDocument();
  });

  test('iconAtEnd and emptyText: icon at the right, "DD MMM YYYY" in grey until used', async () => {
    renderDate({ iconAtEnd: true, emptyText: 'DD MMM YYYY' });
    const input = screen.getByLabelText('Start Date');
    expect(input).toHaveClass('pr-10', 'text-transparent!');
    expect(input).not.toHaveClass('pl-11');
    expect(input.parentElement.querySelector('img')).toHaveClass('right-3');
    expect(screen.getByText('DD MMM YYYY')).toHaveClass('left-3.5', 'text-text-muted');
    await userEvent.click(input);
    expect(screen.queryByText('DD MMM YYYY')).not.toBeInTheDocument();
    await userEvent.type(input, '2028-09-30');
    await userEvent.tab();
    expect(screen.getByText('30 Sep 2028')).not.toHaveClass('text-text-muted');
  });
});

describe('checkbox looks', () => {
  const renderBox = (props) =>
    renderFields({ rememberDevice: false }, (control) => (
      <FormCheckbox
        name="rememberDevice"
        control={control}
        label="Remember this device"
        {...props}
      />
    ));

  test('by default a 16 px box, centred on its label', () => {
    renderBox({});
    const box = screen.getByRole('checkbox', { name: 'Remember this device' });
    expect(box).toHaveClass('size-4');
    expect(box.parentElement).toHaveClass('items-center', 'gap-2.5');
  });

  test('isSmallAtTop: a 13 px box at the top of its label, still a checkbox', async () => {
    const form = renderBox({ isSmallAtTop: true });
    const box = screen.getByRole('checkbox', { name: 'Remember this device' });
    expect(box).toHaveClass('size-[13px]', 'mt-0.5');
    expect(box).not.toHaveClass('size-4');
    expect(box.parentElement).toHaveClass('items-start', 'gap-2');
    await userEvent.click(screen.getByText('Remember this device'));
    expect(form.getValues('rememberDevice')).toBe(true);
  });
});

test('the checkbox gives true or false, also with the keyboard', async () => {
  const form = renderFields({ rememberDevice: false }, (control) => (
    <FormCheckbox name="rememberDevice" control={control} label="Remember this device" />
  ));
  await userEvent.click(screen.getByText('Remember this device'));
  expect(form.getValues('rememberDevice')).toBe(true);
  expect(screen.getByRole('checkbox', { name: 'Remember this device' })).toHaveFocus();
  await userEvent.keyboard(' ');
  expect(form.getValues('rememberDevice')).toBe(false);
});

test.each([
  ['auth', 0, null],
  ['onboarding', 1, 'Optional'],
  ['project', 1, '(Optional)'],
  ['app', 1, 'Optional'],
  ['dialog', 1, null],
])('the look %s marks required and optional fields as in Figma', (look, stars, optionalText) => {
  renderFields(
    { name: '', kind: '' },
    (control) => (
      <>
        <FormInput name="name" control={control} label="Name" />
        <FormSelect name="kind" control={control} label="Kind" options={[]} optional />
      </>
    ),
    { look },
  );
  expect(screen.queryAllByText('*')).toHaveLength(stars);
  expect(screen.queryByText(/optional/i)?.textContent ?? null).toBe(optionalText);
});

test('the look app has 40 px fields, a red star and the placeholder color for "Optional"', () => {
  renderFields(
    { name: '', kind: '' },
    (control) => (
      <>
        <FormInput name="name" control={control} label="Name" />
        <FormSelect name="kind" control={control} label="Kind" options={[]} optional />
      </>
    ),
    { look: 'app' },
  );
  expect(screen.getByLabelText('Name')).toHaveClass('h-10', 'bg-control-soft', 'text-sm');
  expect(screen.getByText('*')).toHaveClass('text-destructive');
  expect(screen.getByText('Optional')).toHaveClass('text-placeholder');
});

test('the look dialog has 44 px fields on the page color and a red star', () => {
  renderFields(
    { name: '', kind: '' },
    (control) => (
      <>
        <FormInput name="name" control={control} label="Name" />
        <FormSelect name="kind" control={control} label="Kind" options={[]} />
      </>
    ),
    { look: 'dialog' },
  );
  expect(screen.getByLabelText('Name')).toHaveClass('h-11', 'bg-page', 'text-cell');
  expect(screen.getByLabelText('Kind')).toHaveClass('h-11', 'bg-page');
  expect(screen.getAllByText('*')[0]).toHaveClass('text-destructive');
});

test.each([
  [false, 1, null],
  [true, 0, 'Optional'],
])('a phone with optional %s shows %i star and "%s"', (optional, stars, optionalText) => {
  renderFields(
    { phoneCountry: 'IN', phoneNumber: '' },
    (control) => (
      <FormPhone
        countryName="phoneCountry"
        numberName="phoneNumber"
        control={control}
        label="Phone"
        optional={optional}
      />
    ),
    { look: 'app' },
  );
  expect(screen.queryAllByText('*')).toHaveLength(stars);
  expect(screen.queryByText('Optional')?.textContent ?? null).toBe(optionalText);
});
