import { forgotPasswordSchema } from '@construction/shared';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import arrowIcon from '../../../assets/icons/arrow-right-large.svg';
import mailIcon from '../../../assets/icons/mail.svg';
import { FormInput } from '../../../components/form/index.js';
import { AuthLayout } from '../../../components/layout/AuthLayout.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { forgotPassword } from '../../../slices/authSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';
import { BackToSignIn } from './BackToSignIn.jsx';
import { RESET_BRAND_DESCRIPTION } from './brandDescription.js';
import { LinkSent } from './LinkSent.jsx';

// The API sends no second email within this time, so the page waits as long.
const RESEND_AFTER_MS = 60 * 1000;

/** Asks for the work email, then shows the same "Check your email" whether or not it has an account. */
export function ForgotPassword() {
  const dispatch = useDispatch();
  const [sent, setSent] = useState(null);
  const [formError, setFormError] = useState(null);
  const form = useAppForm({ schema: forgotPasswordSchema, defaultValues: { email: '' } });
  const { control, handleSubmit, formState } = form;

  /** Resolves to the error message, or null when the API accepted the address. */
  const send = async (email) => {
    const result = await dispatch(forgotPassword({ email }));
    if (forgotPassword.rejected.match(result)) return result.payload;
    setSent({ email, resendAt: Date.now() + RESEND_AFTER_MS });
    return null;
  };

  const submit = async ({ email }) => {
    setFormError(null);
    const error = await send(email);
    if (error) setFormError(applyServerErrors(error, form));
  };

  if (sent) {
    return <LinkSent {...sent} onResend={send} onChangeEmail={() => setSent(null)} />;
  }
  return (
    <AuthLayout brandDescription={RESET_BRAND_DESCRIPTION}>
      <div className="flex flex-col gap-1">
        <h1 className="text-title font-bold">Forgot Password?</h1>
        <p className="text-body text-text-muted">
          Enter your work email and we will send you a link to set a new password.
        </p>
      </div>
      {formError && <Alert>{formError}</Alert>}
      <form className="flex flex-col gap-5 pt-1" noValidate onSubmit={handleSubmit(submit)}>
        <FormInput
          name="email"
          control={control}
          label="Work email"
          icon={mailIcon}
          type="email"
          autoComplete="username"
          placeholder="name@company.com"
          autoFocus
        />
        <Button type="submit" size="large" endIcon={arrowIcon} isLoading={formState.isSubmitting}>
          Send Reset Link
        </Button>
      </form>
      <BackToSignIn />
    </AuthLayout>
  );
}
