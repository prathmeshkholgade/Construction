import {
  checkImage,
  COUNTRIES,
  createOrganizationSchema,
  ORGANIZATION_TYPES,
} from '@construction/shared';
import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import arrowLeftIcon from '../../../assets/icons/arrow-left.svg';
import arrowIcon from '../../../assets/icons/arrow-right.svg';
import buildingIcon from '../../../assets/icons/building.svg';
import globeIcon from '../../../assets/icons/globe.svg';
import mailIcon from '../../../assets/icons/mail.svg';
import phoneIcon from '../../../assets/icons/phone.svg';
import shapesIcon from '../../../assets/icons/shapes.svg';
import streetIcon from '../../../assets/icons/street.svg';
import { ImagePicker } from '../../../components/form/ImagePicker.jsx';
import { FormInput, FormLook, FormPhone, FormSelect } from '../../../components/form/index.js';
import { OnboardingPage } from '../../../components/layout/OnboardingPage.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { useChosenImage } from '../../../hooks/useChosenImage.js';
import { createOrganization } from '../../../slices/authSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';

// SVG is not accepted, so this differs from Figma (module spec, "Images").
const LOGO_HINT =
  'Supports PNG, JPG or WebP up to 5MB. A square 1:1 ratio is recommended for workspace avatars.';
const COUNTRY_OPTIONS = COUNTRIES.map(({ code, name }) => ({ value: code, label: name }));
const DEFAULT_COUNTRY = 'IN';

const DEFAULTS = {
  name: '',
  type: '',
  businessEmail: '',
  contactPhoneCountry: DEFAULT_COUNTRY,
  contactPhoneNumber: '',
  website: '',
  country: DEFAULT_COUNTRY,
  state: '',
  city: '',
  streetAddress: '',
};

/** "Acme Technologies Inc." gives "AT". */
const initialsOf = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();

function SectionTitle({ children, aside }) {
  return (
    <legend className="mb-3 flex w-full items-center justify-between pb-1">
      <span className="text-label leading-[22px] font-bold text-text-muted uppercase">
        {children}
      </span>
      {aside}
    </legend>
  );
}

/** Step 4 of onboarding. Creating the organization finishes onboarding (OnboardingRoute). */
export function CreateOrganization() {
  const dispatch = useDispatch();
  const [logo, chooseLogo] = useChosenImage();
  const [logoError, setLogoError] = useState(null);
  const [progress, setProgress] = useState(null);
  const [alert, setAlert] = useState(null);
  const form = useAppForm({ schema: createOrganizationSchema, defaultValues: DEFAULTS });
  const { control, handleSubmit, formState } = form;
  const name = useWatch({ control, name: 'name' });

  const selectLogo = (file) => {
    const message = checkImage(file);
    setLogoError(message);
    if (!message) chooseLogo(file);
  };
  const removeLogo = () => {
    setLogoError(null);
    chooseLogo(null);
  };

  const submit = async (values) => {
    setAlert(null);
    if (logo) setProgress(0);
    const result = await dispatch(
      createOrganization({ values, logo: logo?.file, onProgress: setProgress }),
    );
    setProgress(null);
    if (createOrganization.fulfilled.match(result)) return;
    const { logo: logoMessages, ...fields } = result.payload.fields ?? {};
    if (logoMessages) {
      setLogoError(logoMessages[0]);
      if (Object.keys(fields).length === 0) return;
    }
    const message = applyServerErrors({ ...result.payload, fields }, form);
    if (message) setAlert(message);
  };

  return (
    <OnboardingPage
      step={4}
      title="Create Your Organization"
      description="Tell us about your organization to set up your workspace."
    >
      {alert && <Alert tone="error">{alert}</Alert>}
      <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit(submit)}>
        <FormLook value="onboarding">
          <fieldset className="flex flex-col gap-3">
            <SectionTitle
              aside={
                <span className="text-caption leading-[22px] font-semibold text-accent">
                  * Required fields
                </span>
              }
            >
              1. Basic Company Information
            </SectionTitle>
            <ImagePicker
              look="logo"
              label="Organization logo"
              title="Upload Organization Logo"
              uploadText="Choose File"
              imageUrl={logo?.url ?? null}
              initials={initialsOf(name)}
              hint={LOGO_HINT}
              error={logoError}
              progress={progress}
              disabled={formState.isSubmitting}
              onSelect={selectLogo}
              onRemove={removeLogo}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <FormInput
                name="name"
                control={control}
                label="Organization Name"
                icon={buildingIcon}
                autoComplete="organization"
              />
              <FormSelect
                name="type"
                control={control}
                label="Organization Type"
                icon={shapesIcon}
                options={ORGANIZATION_TYPES}
                placeholder="Select a type"
              />
              <FormInput
                name="businessEmail"
                control={control}
                label="Business Email"
                type="email"
                icon={mailIcon}
                autoComplete="email"
              />
              <FormPhone
                countryName="contactPhoneCountry"
                numberName="contactPhoneNumber"
                control={control}
                label="Contact Number"
                icon={phoneIcon}
                compact
              />
              <div className="sm:col-span-2">
                <FormInput
                  name="website"
                  control={control}
                  label="Company Website"
                  optional
                  type="url"
                  icon={globeIcon}
                  placeholder="https://www.example.com"
                  autoComplete="url"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <SectionTitle
              aside={
                <span className="text-caption leading-[22px] text-text-muted">
                  Regional Compliance
                </span>
              }
            >
              2. Location &amp; Region
            </SectionTitle>
            <div className="grid gap-3 sm:grid-cols-3">
              <FormSelect
                name="country"
                control={control}
                label="Country"
                options={COUNTRY_OPTIONS}
                autoComplete="country"
              />
              <FormInput
                name="state"
                control={control}
                label="State / Region"
                autoComplete="address-level1"
              />
              <FormInput name="city" control={control} label="City" autoComplete="address-level2" />
              <div className="sm:col-span-3">
                <FormInput
                  name="streetAddress"
                  control={control}
                  label="Complete Street Address"
                  icon={streetIcon}
                  autoComplete="street-address"
                />
              </div>
            </div>
          </fieldset>
        </FormLook>

        <div className="flex items-center justify-between gap-3 pt-2">
          <Button
            variant="secondary"
            size="small"
            startIcon={arrowLeftIcon}
            to={ROUTE_PATHS.profile}
          >
            Back
          </Button>
          <Button type="submit" endIcon={arrowIcon} isLoading={formState.isSubmitting}>
            Setup Organization
          </Button>
        </div>
      </form>
    </OnboardingPage>
  );
}
