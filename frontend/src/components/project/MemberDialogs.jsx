import { addMemberSchema, DEFAULT_COUNTRY, updateMemberSchema } from '@construction/shared';
import { useCallback, useEffect, useId, useState } from 'react';
import { useDispatch } from 'react-redux';
import userIcon from '../../assets/icons/user.svg';
import atIcon from '../../assets/project/at-sign-muted.svg';
import briefcaseIcon from '../../assets/project/briefcase-muted.svg';
import mobileIcon from '../../assets/project/mobile-muted.svg';
import { useAppForm } from '../../hooks/useAppForm.js';
import {
  addMember,
  loadAvailableContacts,
  setMemberStatus,
  updateMember,
} from '../../slices/projectSlice.js';
import { applyServerErrors } from '../../utils/applyServerErrors.js';
import { FormInput, FormLook, FormPhone, FormSelect } from '../form/index.js';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';
import { Dialog } from '../ui/Dialog.jsx';
import { LoadFailed } from '../ui/LoadFailed.jsx';

const EMPTY_CONTACT = {
  fullName: '',
  email: '',
  phoneCountry: DEFAULT_COUNTRY,
  phoneNumber: '',
  designation: '',
};

/** A contact's details: full name, email, direct phone and designation, under `contact.`. */
function ContactFields({ control }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormInput
        name="contact.fullName"
        control={control}
        label="Full Name"
        icon={userIcon}
        placeholder="e.g. Rajesh Kumar"
      />
      <FormInput
        name="contact.email"
        control={control}
        label="Email Address"
        type="email"
        icon={atIcon}
        placeholder="e.g. rajesh.kumar@apexinfra.com"
      />
      <FormPhone
        countryName="contact.phoneCountry"
        numberName="contact.phoneNumber"
        control={control}
        label="Direct Phone Number"
        optional
        icon={mobileIcon}
        placeholder="98111 22334"
        compact
      />
      <FormInput
        name="contact.designation"
        control={control}
        label="Designation"
        optional
        icon={briefcaseIcon}
        placeholder="e.g. Site Engineer"
      />
    </div>
  );
}

function ProjectRoleField({ control }) {
  return (
    <FormInput
      name="projectRole"
      control={control}
      label="Project Role"
      placeholder="e.g. Site Engineer"
    />
  );
}

/** "Existing contact" or "New contact": which part of Add Member is filled in. */
function ContactChoice({ value, onChange }) {
  const name = useId();
  const options = [
    ['existing', 'Existing contact'],
    ['new', 'New contact'],
  ];
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="pb-1.5 text-action font-semibold text-text">Person</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map(([option, label]) => (
          <label
            key={option}
            className={`flex h-11 cursor-pointer items-center gap-2 rounded-control px-3.5 text-cell text-text has-focus-visible:ring-2 has-focus-visible:ring-primary ${value === option ? 'bg-secondary font-semibold' : 'bg-page'}`}
          >
            <input
              type="radio"
              name={name}
              className="accent-primary"
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Add Member (figma.md, no frame; based on the Add Milestone dialog): one of the partner's
 * contacts not assigned here, or a new contact, with a project role. With no contact left only
 * "New contact" is offered. onAdded(member) after saving. Render it only while open.
 */
export function AddMemberDialog({ projectId, partnerId, onAdded, onCancel }) {
  const dispatch = useDispatch();
  const formId = useId();
  const [contacts, setContacts] = useState({ status: 'loading', items: [], error: null });
  const [choice, setChoice] = useState('existing');
  const [alert, setAlert] = useState(null);
  // Unmounted fields leave the values, so only the chosen part is sent (contactId xor contact).
  const form = useAppForm({
    schema: addMemberSchema,
    defaultValues: { contactId: '', contact: EMPTY_CONTACT, projectRole: '' },
    shouldUnregister: true,
  });
  const { control, handleSubmit, formState } = form;

  const load = useCallback(async () => {
    setContacts({ status: 'loading', items: [], error: null });
    const result = await dispatch(loadAvailableContacts({ projectId, partnerId }));
    if (loadAvailableContacts.fulfilled.match(result)) {
      setContacts({ status: 'loaded', items: result.payload, error: null });
    } else {
      setContacts({ status: 'failed', items: [], error: result.payload });
    }
  }, [dispatch, projectId, partnerId]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (values) => {
    setAlert(null);
    const result = await dispatch(addMember({ projectId, partnerId, values }));
    if (addMember.fulfilled.match(result)) {
      onAdded(result.payload);
      return;
    }
    const message = applyServerErrors(result.payload, form);
    if (message) setAlert(message);
  };

  const { status, items, error } = contacts;
  const hasContacts = items.length > 0;
  const shown = hasContacts ? choice : 'new';
  const options = items.map((contact) => ({
    value: String(contact.id),
    label: contact.designation ? `${contact.fullName} · ${contact.designation}` : contact.fullName,
  }));

  return (
    <Dialog
      title="Add Member"
      description="Assign a person of this organization to the project."
      size="large"
      confirmLabel="Add Member"
      formId={formId}
      isLoading={formState.isSubmitting}
      isConfirmDisabled={status !== 'loaded'}
      error={alert}
      onCancel={onCancel}
    >
      {status === 'loading' && (
        <p role="status" className="py-6 text-center text-caption text-text-muted">
          Loading contacts…
        </p>
      )}
      {status === 'failed' && <LoadFailed message={error?.message} onRetry={load} />}
      {status === 'loaded' && (
        <form
          id={formId}
          className="flex flex-col gap-4"
          noValidate
          onSubmit={handleSubmit(submit)}
        >
          <FormLook value="dialog">
            {hasContacts ? (
              <ContactChoice value={choice} onChange={setChoice} />
            ) : (
              <p className="text-caption text-text-muted">
                Every contact of this organization is already a member here. Enter a new person.
              </p>
            )}
            {shown === 'existing' ? (
              <FormSelect
                name="contactId"
                control={control}
                label="Existing Contact"
                options={options}
                placeholder="Select a person..."
              />
            ) : (
              <ContactFields control={control} />
            )}
            <ProjectRoleField control={control} />
          </FormLook>
        </form>
      )}
    </Dialog>
  );
}

/**
 * Edit Member (figma.md, no frame; based on Add Member): the contact's details, which change on
 * every project of the partner, and the project role here. onSaved(member) after saving.
 */
export function EditMemberDialog({ projectId, partnerId, partnerName, member, onSaved, onCancel }) {
  const dispatch = useDispatch();
  const formId = useId();
  const [alert, setAlert] = useState(null);
  const form = useAppForm({
    schema: updateMemberSchema,
    defaultValues: {
      contact: {
        fullName: member.fullName ?? '',
        email: member.email ?? '',
        phoneCountry: member.phoneCountry ?? DEFAULT_COUNTRY,
        phoneNumber: member.phoneNumber ?? '',
        designation: member.designation ?? '',
      },
      projectRole: member.projectRole ?? '',
    },
  });
  const { control, handleSubmit, formState } = form;

  const submit = async (values) => {
    setAlert(null);
    const result = await dispatch(
      updateMember({ projectId, partnerId, memberId: String(member.id), values }),
    );
    if (updateMember.fulfilled.match(result)) {
      onSaved(result.payload);
      return;
    }
    const message = applyServerErrors(result.payload, form);
    if (message) setAlert(message);
  };

  return (
    <Dialog
      title="Edit Member"
      description={`Contact details change on every project of ${partnerName}. The project role applies to this project only.`}
      size="large"
      confirmLabel="Save Changes"
      formId={formId}
      isLoading={formState.isSubmitting}
      error={alert}
      onCancel={onCancel}
    >
      <form id={formId} className="flex flex-col gap-4" noValidate onSubmit={handleSubmit(submit)}>
        <FormLook value="dialog">
          <ContactFields control={control} />
          <ProjectRoleField control={control} />
        </FormLook>
      </form>
    </Dialog>
  );
}

/** Asks before deactivating or activating a member on this project. onChanged(member). */
export function MemberStatusDialog({ projectId, partnerId, member, onChanged, onCancel }) {
  const dispatch = useDispatch();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const willDeactivate = member.status !== 'inactive';
  const action = willDeactivate ? 'Deactivate' : 'Activate';

  const confirm = async () => {
    setIsSaving(true);
    setError(null);
    const result = await dispatch(
      setMemberStatus({
        projectId,
        partnerId,
        memberId: String(member.id),
        status: willDeactivate ? 'inactive' : 'active',
      }),
    );
    setIsSaving(false);
    if (setMemberStatus.fulfilled.match(result)) onChanged(result.payload);
    else setError(result.payload.message);
  };

  return (
    <ConfirmDialog
      title={`${action} ${member.fullName}?`}
      confirmLabel={action}
      isLoading={isSaving}
      error={error}
      onConfirm={confirm}
      onCancel={onCancel}
    >
      {willDeactivate
        ? `${member.fullName} becomes inactive on this project and no longer counts as allocated. Other projects are not changed.`
        : `${member.fullName} becomes active on this project again. Other projects are not changed.`}
    </ConfirmDialog>
  );
}
