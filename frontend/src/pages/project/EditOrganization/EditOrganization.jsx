import {
  DEFAULT_COUNTRY,
  ERROR_CODES,
  PERMISSIONS,
  updatePartnerSchema,
} from '@construction/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { useNavigate, useParams } from 'react-router';
import { FormLook, FormSelect } from '../../../components/form/index.js';
import { BackTitle } from '../../../components/project/BackTitle.jsx';
import { FormActionBar } from '../../../components/project/FormActionBar.jsx';
import {
  OrganizationInfoCard,
  PrimaryContactCard,
} from '../../../components/project/OrganizationFormParts.jsx';
import {
  PartnerLoading,
  PartnerLoadProblem,
} from '../../../components/project/PartnerLoadStatus.jsx';
import { useExistingOrganization } from '../../../components/project/useExistingOrganization.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { organizationPath, projectPath } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { useOpenProject } from '../../../hooks/useOpenProject.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { loadPartner, updatePartner } from '../../../slices/projectSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';

/** The form values of one contact: empty values become '' and a missing country India. */
const contactValues = (contact) => ({
  fullName: contact.fullName ?? '',
  email: contact.email ?? '',
  phoneCountry: contact.phoneCountry ?? DEFAULT_COUNTRY,
  phoneNumber: contact.phoneNumber ?? '',
  designation: contact.designation ?? '',
});

/**
 * The contacts that can become primary: the partner's people on this project, whose full
 * details the Partner detail carries, and the current primary contact if it is not one of them.
 * Map of contact id (text, as the select gives it) to { label, values }.
 */
function primaryChoices(partner) {
  const choices = new Map();
  const { primaryContact } = partner;
  choices.set(String(primaryContact.id), {
    label: primaryContact.fullName,
    values: contactValues(primaryContact),
  });
  for (const member of partner.members) {
    const id = String(member.contactId);
    if (!choices.has(id)) {
      choices.set(id, { label: member.fullName, values: contactValues(member) });
    }
  }
  return choices;
}

const formValues = (partner) => ({
  name: partner.name,
  type: partner.type,
  partnerRole: partner.partnerRole,
  email: partner.email ?? '',
  phoneCountry: partner.phoneCountry ?? DEFAULT_COUNTRY,
  phoneNumber: partner.phoneNumber ?? '',
  city: partner.city,
  country: partner.country,
  registeredAddress: partner.registeredAddress ?? '',
  primaryContactId: String(partner.primaryContact.id),
  primaryContact: contactValues(partner.primaryContact),
});

/**
 * Edit Organization (/projects/:projectId/organizations/:partnerId/edit, no Figma frame: the Add
 * Organization form, filled in). Changes the partner everywhere, its role on this project and its
 * primary contact; another of its people here can be chosen as primary (README, "Partners").
 */
export function EditOrganization() {
  const { project } = useOpenProject();
  const { partnerId } = useParams();
  const dispatch = useDispatch();
  const canManage = usePermission(PERMISSIONS.partnersManage);
  const projectId = String(project.id);
  const backTo = organizationPath(projectId, partnerId);
  const [state, setState] = useState({ partner: null, error: null });

  const load = useCallback(async () => {
    setState({ partner: null, error: null });
    const result = await dispatch(loadPartner({ projectId, partnerId }));
    if (loadPartner.fulfilled.match(result)) setState({ partner: result.payload, error: null });
    else setState({ partner: null, error: result.payload });
  }, [dispatch, projectId, partnerId]);

  useEffect(() => {
    if (canManage) load();
  }, [canManage, load]);

  let content = <PartnerLoading />;
  if (!canManage) {
    content = (
      <>
        <Alert>{ERROR_CODES.FORBIDDEN.message}</Alert>
        <FormActionBar backTo={backTo} />
      </>
    );
  } else if (state.error) {
    content = <PartnerLoadProblem projectId={projectId} error={state.error} onRetry={load} />;
  } else if (state.partner) {
    content = (
      <EditOrganizationForm projectId={projectId} partner={state.partner} backTo={backTo} />
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-4 sm:px-1">
      <BackTitle title="Edit Organization" backTo={backTo} backLabel="Back to organization" />
      {content}
    </div>
  );
}

function EditOrganizationForm({ projectId, partner, backTo }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [alert, setAlert] = useState(null);
  const [choices] = useState(() => primaryChoices(partner));
  const existing = useExistingOrganization({
    projectId,
    onAdded: () => navigate(projectPath(projectId)),
  });
  const form = useAppForm({ schema: updatePartnerSchema, defaultValues: formValues(partner) });
  const { control, handleSubmit, formState, setValue } = form;

  // Choosing another primary contact fills in that contact's details.
  const chosenId = useWatch({ control, name: 'primaryContactId' });
  const shownId = useRef(chosenId);
  useEffect(() => {
    if (chosenId === shownId.current) return;
    shownId.current = chosenId;
    const choice = choices.get(chosenId);
    if (!choice) return;
    for (const [key, value] of Object.entries(choice.values)) {
      setValue(`primaryContact.${key}`, value, { shouldDirty: true });
    }
  }, [chosenId, choices, setValue]);

  const submit = async (values) => {
    setAlert(null);
    existing.offer(null);
    const result = await dispatch(
      updatePartner({ projectId, partnerId: partner.partnerId, values }),
    );
    if (updatePartner.fulfilled.match(result)) {
      navigate(backTo);
      return;
    }
    existing.offer(result.payload, values.name);
    const message = applyServerErrors(result.payload, form);
    if (message) setAlert(message);
  };

  const options = [...choices].map(([value, { label }]) => ({ value, label }));

  return (
    <>
      <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit(submit)}>
        {alert && <Alert>{alert}</Alert>}
        <FormLook value="app">
          <OrganizationInfoCard control={control} nameNote={existing.nameNote} />
          <PrimaryContactCard
            control={control}
            before={
              <div className="min-w-0 md:col-span-2">
                <FormSelect
                  name="primaryContactId"
                  control={control}
                  label="Primary Contact"
                  options={options}
                />
              </div>
            }
          />
        </FormLook>
        <FormActionBar backTo={backTo}>
          <Button
            type="submit"
            size="dialog"
            className="px-8 font-semibold"
            isLoading={formState.isSubmitting}
          >
            Save Changes
          </Button>
        </FormActionBar>
      </form>
      {existing.dialog}
    </>
  );
}
