import { checkImage, DEPARTMENTS, profileSchema } from '@construction/shared';
import { useEffect, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import arrowIcon from '../../../assets/icons/arrow-right.svg';
import shieldIcon from '../../../assets/icons/shield.svg';
import { ImagePicker } from '../../../components/form/ImagePicker.jsx';
import { FormInput, FormLook, FormPhone, FormSelect } from '../../../components/form/index.js';
import { FooterLinks } from '../../../components/layout/FooterLinks.jsx';
import { OnboardingSteps } from '../../../components/layout/OnboardingSteps.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { useImageUrl } from '../../../hooks/useImageUrl.js';
import { saveProfile, selectUser } from '../../../slices/authSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';
import { LockedEmail } from './LockedEmail.jsx';

const PHOTO_HINT =
  'Supports JPG, PNG or WebP up to 5MB. Recommended min 400×400px. This avatar will sync with your Ecosystem directory.';

const initialsOf = (...names) =>
  names
    .map((name) => name?.trim()[0] ?? '')
    .join('')
    .toUpperCase();

/** Fields that are empty in the session are null; the form needs text. */
const defaultsOf = (user) => ({
  firstName: user.firstName ?? '',
  lastName: user.lastName ?? '',
  displayName: user.displayName ?? '',
  phoneCountry: user.phoneCountry ?? '',
  phoneNumber: user.phoneNumber ?? '',
  jobTitle: user.jobTitle ?? '',
  department: user.department ?? '',
  removePhoto: false,
});

/** A chosen photo with an address for its preview, freed when it is replaced or the page closes. */
function useChosenPhoto() {
  const [photo, setPhoto] = useState(null);
  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo]);
  const choose = (file) => setPhoto(file && { file, url: URL.createObjectURL(file) });
  return [photo, choose];
}

/** Step 3 of onboarding. Saving leads to the organization step (OnboardingRoute). */
export function Profile() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const storedPhotoUrl = useImageUrl(user.photoPath);
  const [photo, choosePhoto] = useChosenPhoto();
  const [photoError, setPhotoError] = useState(null);
  const [progress, setProgress] = useState(null);
  const [alert, setAlert] = useState(null);
  const form = useAppForm({ schema: profileSchema, defaultValues: defaultsOf(user) });
  const { control, handleSubmit, formState, setValue } = form;
  const [firstName, lastName, removePhoto] = useWatch({
    control,
    name: ['firstName', 'lastName', 'removePhoto'],
  });
  const imageUrl = photo?.url ?? (removePhoto ? null : storedPhotoUrl);

  const selectPhoto = (file) => {
    const message = checkImage(file);
    setPhotoError(message);
    if (message) return;
    choosePhoto(file);
    setValue('removePhoto', false);
  };
  const removeChosenPhoto = () => {
    setPhotoError(null);
    choosePhoto(null);
    setValue('removePhoto', true);
  };

  const submit = async (values) => {
    setAlert(null);
    if (photo) setProgress(0);
    const result = await dispatch(
      saveProfile({ values, photo: photo?.file, onProgress: setProgress }),
    );
    setProgress(null);
    if (saveProfile.fulfilled.match(result)) return;
    const { photo: photoMessages, ...fields } = result.payload.fields ?? {};
    if (photoMessages) {
      setPhotoError(photoMessages[0]);
      if (Object.keys(fields).length === 0) return;
    }
    const message = applyServerErrors({ ...result.payload, fields }, form);
    if (message) setAlert(message);
  };

  return (
    <div className="px-4 pt-[26px] pb-2 sm:px-6">
      <div className="mx-auto flex w-full max-w-[576px] flex-col gap-4">
        <OnboardingSteps current={3} />
        <section
          className="flex flex-col gap-6 rounded-card bg-surface p-4 sm:p-6"
          aria-labelledby="profile-title"
        >
          <header className="flex flex-col gap-1">
            <p className="flex flex-wrap items-center gap-1 text-micro leading-[22px]">
              <span className="rounded-sm bg-tint px-1 py-0.5 font-bold tracking-[0.55px] text-primary-strong uppercase">
                Enterprise Cloud
              </span>
              <span className="text-text-muted">Central Workspaces</span>
            </p>
            <h1 className="text-title font-bold text-text" id="profile-title">
              Complete Your Profile
            </h1>
            <p className="text-body text-text-muted">
              Tell us a little about yourself to personalize your workspace across all your
              connected business applications.
            </p>
          </header>

          <ImagePicker
            label="Profile photo"
            uploadText="Upload Photo"
            imageUrl={imageUrl}
            initials={initialsOf(firstName, lastName)}
            hint={PHOTO_HINT}
            error={photoError}
            progress={progress}
            disabled={formState.isSubmitting}
            onSelect={selectPhoto}
            onRemove={removeChosenPhoto}
          />

          {alert && <Alert tone="error">{alert}</Alert>}

          <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit(submit)}>
            <FormLook value="onboarding">
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-3 flex w-full items-center justify-between pb-1">
                  <span className="text-label leading-[22px] font-bold text-text-muted uppercase">
                    1. Personal Information
                  </span>
                  <span className="text-caption leading-[22px] font-semibold text-accent">
                    * Required fields
                  </span>
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormInput
                    name="firstName"
                    control={control}
                    label="First Name"
                    autoComplete="given-name"
                  />
                  <FormInput
                    name="lastName"
                    control={control}
                    label="Last Name"
                    autoComplete="family-name"
                  />
                  <FormInput
                    name="displayName"
                    control={control}
                    label="Display Name"
                    optional
                    autoComplete="nickname"
                  />
                  <LockedEmail email={user.email} />
                  <div className="sm:col-span-2">
                    <FormPhone
                      countryName="phoneCountry"
                      numberName="phoneNumber"
                      control={control}
                      label="Phone Number"
                    />
                  </div>
                  <FormInput
                    name="jobTitle"
                    control={control}
                    label="Job Title / Designation"
                    optional
                    autoComplete="organization-title"
                  />
                  <FormSelect
                    name="department"
                    control={control}
                    label="Department"
                    optional
                    options={DEPARTMENTS}
                    placeholder="Select a department"
                  />
                </div>
              </fieldset>
            </FormLook>

            <div className="flex flex-col gap-4 pt-2">
              {/* "Back" is hidden: the steps before this one are finished (figma.md, answer 5). */}
              <div className="flex justify-end">
                <Button type="submit" endIcon={arrowIcon} isLoading={formState.isSubmitting}>
                  Continue to Organization Setup
                </Button>
              </div>
              <p className="flex items-center justify-center gap-1 rounded-control bg-control-soft p-2 text-center text-caption leading-[22px] text-text-muted">
                <img className="shrink-0" src={shieldIcon} alt="" />
                <span>
                  You can update your personal information and preferences at any time from your
                  central Account Settings.
                </span>
              </p>
            </div>
          </form>
        </section>
        <div className="pt-0 pb-2">
          <FooterLinks look="onboarding" />
        </div>
      </div>
    </div>
  );
}
