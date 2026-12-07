import {
  COUNTRIES,
  createPartnerSchema,
  DEFAULT_COUNTRY,
  ERROR_CODES,
  PARTNER_ROLES,
  PARTNER_TYPES,
  partnerMessages,
  PERMISSIONS,
} from '@construction/shared';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router';
import phoneIcon from '../../../assets/icons/phone.svg';
import userIcon from '../../../assets/icons/user.svg';
import atIcon from '../../../assets/project/at-sign-muted.svg';
import briefcaseIcon from '../../../assets/project/briefcase-muted.svg';
import cityIcon from '../../../assets/project/city-muted.svg';
import contactIcon from '../../../assets/project/contact-card.svg';
import mailIcon from '../../../assets/project/mail-muted.svg';
import mobileIcon from '../../../assets/project/mobile-muted.svg';
import organizationIcon from '../../../assets/project/organization-light.svg';
import { FormInput, FormLook, FormPhone, FormSelect } from '../../../components/form/index.js';
import { BackTitle } from '../../../components/project/BackTitle.jsx';
import { ChooseOrganizationDialog } from '../../../components/project/ChooseOrganizationDialog.jsx';
import { FormActionBar } from '../../../components/project/FormActionBar.jsx';
import { InfoCallout } from '../../../components/project/InfoCallout.jsx';
import { NumberedFormCard } from '../../../components/project/NumberedFormCard.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { projectPath } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { useOpenProject } from '../../../hooks/useOpenProject.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { createPartner, loadAvailablePartners } from '../../../slices/projectSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';

const COUNTRY_OPTIONS = COUNTRIES.map(({ code, name }) => ({ value: code, label: name }));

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
  // The partner with the name just refused: { partnerId, name }, and what its link found.
  const [taken, setTaken] = useState(null);
  const [choose, setChoose] = useState(null);
  const form = useAppForm({ schema: createPartnerSchema, defaultValues: DEFAULTS });
  const { control, handleSubmit, formState } = form;

  const submit = async (values) => {
    setAlert(null);
    setTaken(null);
    const result = await dispatch(createPartner({ projectId, values }));
    if (createPartner.fulfilled.match(result)) {
      navigate(backTo);
      return;
    }
    const partnerId = result.payload.details?.existingPartnerId;
    if (partnerId) setTaken({ partnerId, name: values.name, note: null });
    const message = applyServerErrors(result.payload, form);
    if (message) setAlert(message);
  };

  // Opens the choose dialog with the existing partner chosen, or says it is on this project.
  const chooseExisting = async () => {
    const result = await dispatch(loadAvailablePartners({ projectId, search: taken.name }));
    if (!loadAvailablePartners.fulfilled.match(result)) {
      setTaken({ ...taken, note: result.payload.message });
      return;
    }
    const isAvailable = result.payload.partners.some(({ id }) => id === taken.partnerId);
    if (isAvailable) setChoose({ search: taken.name, partnerId: taken.partnerId });
    else setTaken({ ...taken, note: partnerMessages.partnerId.alreadyOnProject });
  };

  return (
    <>
      <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit(submit)}>
        {alert && <Alert>{alert}</Alert>}
        <FormLook value="app">
          <NumberedFormCard
            part={1}
            icon={organizationIcon}
            title="Organization Information"
            description="Core company profile, legal classification, and headquarters address."
          >
            <div className="grid gap-x-6 gap-y-4 pt-1 text-sm text-text md:grid-cols-2 xl:grid-cols-3">
              <div className="flex min-w-0 flex-col gap-1">
                <FormInput
                  name="name"
                  control={control}
                  label="Organization Name"
                  placeholder="e.g. Apex Infra & Engineering Pvt Ltd"
                  autoComplete="organization"
                />
                {taken && (
                  <p className="text-caption text-text-muted">
                    <button
                      type="button"
                      className="cursor-pointer font-semibold text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
                      onClick={chooseExisting}
                    >
                      Choose the existing organization
                    </button>
                    {taken.note && (
                      <span role="status" className="block pt-1">
                        {taken.note}
                      </span>
                    )}
                  </p>
                )}
              </div>
              <FormSelect
                name="type"
                control={control}
                label="Organization Type"
                options={PARTNER_TYPES}
                placeholder="Select classification type..."
              />
              <FormSelect
                name="partnerRole"
                control={control}
                label="Organization Role"
                options={PARTNER_ROLES}
                placeholder="Select Role...."
              />
              <FormInput
                name="email"
                control={control}
                label="Company Email"
                type="email"
                icon={mailIcon}
                placeholder="e.g. contact@apexinfra.com"
              />
              <FormPhone
                countryName="phoneCountry"
                numberName="phoneNumber"
                control={control}
                label="Company Phone"
                optional
                icon={phoneIcon}
                placeholder="98765 43210"
                compact
              />
              <FormInput
                name="city"
                control={control}
                label="City"
                icon={cityIcon}
                placeholder="e.g. Bhopal"
              />
              <FormSelect
                name="country"
                control={control}
                label="Country"
                options={COUNTRY_OPTIONS}
              />
              <div className="min-w-0 md:col-span-2">
                <FormInput
                  name="registeredAddress"
                  control={control}
                  label="Company Registered Address"
                  optional
                  placeholder="Registered office or fabrication yard address, street, postal code, district..."
                />
              </div>
            </div>
          </NumberedFormCard>
          <NumberedFormCard
            part={2}
            icon={contactIcon}
            tone="soft"
            title="Primary Contact Details"
            description="Designated point of contact for this organization in the registry."
          >
            <InfoCallout>
              Primary contacts are registered as organizational representatives. Project membership
              and permission assignments occur when allocating this organization to specific
              projects.
            </InfoCallout>
            <div className="grid gap-x-6 gap-y-4 pt-1 text-sm text-text md:grid-cols-2">
              <FormInput
                name="primaryContact.fullName"
                control={control}
                label="Full Name"
                icon={userIcon}
                placeholder="e.g. Rajesh Kumar"
              />
              <FormInput
                name="primaryContact.email"
                control={control}
                label="Email Address"
                type="email"
                icon={atIcon}
                placeholder="e.g. rajesh.kumar@apexinfra.com"
              />
              <FormPhone
                countryName="primaryContact.phoneCountry"
                numberName="primaryContact.phoneNumber"
                control={control}
                label="Direct Phone Number"
                optional
                icon={mobileIcon}
                placeholder="98111 22334"
                compact
              />
              <FormInput
                name="primaryContact.designation"
                control={control}
                label="Designation"
                optional
                icon={briefcaseIcon}
                placeholder="e.g. Director of Operations / Managing Partner"
              />
              {/* Not in Figma: the primary contact's role on this project (README, "Partners"). */}
              <FormInput
                name="primaryContact.projectRole"
                control={control}
                label="Project Role"
                optional
                placeholder="e.g. Site Engineer"
              />
            </div>
          </NumberedFormCard>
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
      {choose && (
        <ChooseOrganizationDialog
          projectId={projectId}
          initialSearch={choose.search}
          chosenPartnerId={choose.partnerId}
          onAdded={() => navigate(backTo)}
          onCancel={() => setChoose(null)}
        />
      )}
    </>
  );
}
