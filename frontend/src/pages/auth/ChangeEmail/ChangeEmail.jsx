import { changeEmailSchema } from '@construction/shared';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router';
import arrowIcon from '../../../assets/icons/arrow-right-outline.svg';
import mailIcon from '../../../assets/icons/mail.svg';
import { FormInput } from '../../../components/form/index.js';
import { AuthLayout } from '../../../components/layout/AuthLayout.jsx';
import { LogoutButton } from '../../../components/layout/LogoutButton.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { changeEmail, selectUser } from '../../../slices/authSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';

/** No Figma frame: built from the parts of verify email. Starts with the address to correct. */
export function ChangeEmail() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { email } = useSelector(selectUser);
  const [formError, setFormError] = useState(null);
  const form = useAppForm({ schema: changeEmailSchema, defaultValues: { email } });
  const { control, handleSubmit, formState } = form;

  const submit = async (values) => {
    setFormError(null);
    const result = await dispatch(changeEmail(values));
    if (changeEmail.fulfilled.match(result)) {
      navigate(ROUTE_PATHS.verifyEmail, { replace: true, state: { codeSent: true } });
      return;
    }
    // A verified user is moved on by OnboardingRoute.
    setFormError(applyServerErrors(result.payload, form));
  };

  return (
    <AuthLayout
      brandDescription="Create your account and access a connected workspace for all your business needs with unified security, billing, and team controls."
      corner={<LogoutButton />}
    >
      <div className="flex flex-col font-ui">
        <h1 className="text-3xl font-bold tracking-tight">Change Your Email</h1>
        <p className="mt-[7px] max-w-[464px] text-sm leading-relaxed text-hint">
          Enter the correct work email. We&apos;ll send a new 6-digit verification code to it, and
          the code sent before stops working.
        </p>
        {formError && (
          <div className="mt-5">
            <Alert>{formError}</Alert>
          </div>
        )}
        <form
          className="mt-8 flex max-w-[464px] flex-col gap-8"
          noValidate
          onSubmit={handleSubmit(submit)}
        >
          <FormInput
            name="email"
            control={control}
            label="New work email"
            icon={mailIcon}
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            autoFocus
          />
          <div className="flex flex-col gap-3">
            <Button
              type="submit"
              size="tall"
              endIcon={arrowIcon}
              isLoading={formState.isSubmitting}
            >
              Send code
            </Button>
            <Button variant="outline" size="tall" to={ROUTE_PATHS.verifyEmail} replace>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}
