import {
  createPartnerSchema,
  DEFAULT_COUNTRY,
  ERROR_CODES,
  PERMISSIONS,
} from '@construction/shared';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router';
import { FormInput, FormLook } from '../../../components/form/index.js';
import { BackTitle } from '../../../components/project/BackTitle.jsx';
import { FormActionBar } from '../../../components/project/FormActionBar.jsx';
import {
  OrganizationInfoCard,
  PrimaryContactCard,
} from '../../../components/project/OrganizationFormParts.jsx';
import { useExistingOrganization } from '../../../components/project/useExistingOrganization.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { projectPath } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { useOpenProject } from '../../../hooks/useOpenProject.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { createPartner } from '../../../slices/projectSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';

const DEFAULTS = {
  name: '',
  type: '',
  partnerRole: '',
  email: '',
  phoneCountry: DEFAULT_COUNTRY,
  phoneNumber: '',
  city: '',
  country: DEFAULT_COUNTRY,
  registeredAddress: '',
  primaryContact: {
    fullName: '',
    email: '',
    phoneCountry: DEFAULT_COUNTRY,
    phoneNumber: '',
    designation: '',
    projectRole: '',
  },
};

/**
 * Add Organization (/projects/:projectId/organizations/new, Figma 2019:35280): a new partner, its
 * primary contact and its role on this project, saved in one step. A name already used offers
 * the existing partner instead. Without partners.manage the page says what the API would answer.
 */
export function AddOrganization() {
  const { project } = useOpenProject();
  const canManage = usePermission(PERMISSIONS.partnersManage);
  const backTo = projectPath(project.id);
  return (
    <div className="flex flex-col gap-6 pb-4 sm:px-1">
      <BackTitle title="Add Organization" backTo={backTo} backLabel="Back to project" />
      {canManage ? (
        <AddOrganizationForm projectId={String(project.id)} backTo={backTo} />
      ) : (
        <>
          <Alert>{ERROR_CODES.FORBIDDEN.message}</Alert>
          <FormActionBar backTo={backTo} />
        </>
      )}
    </div>
  );
}

function AddOrganizationForm({ projectId, backTo }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [alert, setAlert] = useState(null);
  const existing = useExistingOrganization({ projectId, onAdded: () => navigate(backTo) });
  const form = useAppForm({ schema: createPartnerSchema, defaultValues: DEFAULTS });
  const { control, handleSubmit, formState } = form;

  const submit = async (values) => {
    setAlert(null);
    existing.offer(null);
    const result = await dispatch(createPartner({ projectId, values }));
    if (createPartner.fulfilled.match(result)) {
      navigate(backTo);
      return;
    }
    existing.offer(result.payload, values.name);
    const message = applyServerErrors(result.payload, form);
    if (message) setAlert(message);
  };

  return (
    <>
      <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit(submit)}>
        {alert && <Alert>{alert}</Alert>}
        <FormLook value="app">
          <OrganizationInfoCard control={control} nameNote={existing.nameNote} />
          <PrimaryContactCard
            control={control}
            after={
              // Not in Figma: the primary contact's role on this project (README, "Partners").
              <FormInput
                name="primaryContact.projectRole"
                control={control}
                label="Project Role"
                optional
                placeholder="e.g. Site Engineer"
              />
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
            Add Organization
          </Button>
        </FormActionBar>
      </form>
      {existing.dialog}
    </>
  );
}
