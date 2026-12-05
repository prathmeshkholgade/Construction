import { authMessages, verifyEmailSchema } from '@construction/shared';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router';
import arrowIcon from '../../../assets/icons/arrow-right-outline.svg';
import mailIcon from '../../../assets/icons/mail-outline.svg';
import { FormCode, FormLook } from '../../../components/form/index.js';
import { AuthLayout } from '../../../components/layout/AuthLayout.jsx';
import { LogoutButton } from '../../../components/layout/LogoutButton.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { resendCode, selectResendAt, selectUser, verifyEmail } from '../../../slices/authSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';
import { ResendCode } from './ResendCode.jsx';

export function VerifyEmail() {
  const dispatch = useDispatch();
  const { email } = useSelector(selectUser);
  const resendAt = useSelector(selectResendAt);
  // After "change email" a code was sent to the new address.
  const { state } = useLocation();
  const [notice, setNotice] = useState(
    state?.codeSent ? { tone: 'success', message: authMessages.codeSent } : null,
  );
  const [isResending, setIsResending] = useState(false);
  const form = useAppForm({
    schema: verifyEmailSchema,
    defaultValues: { code: '' },
    // Else the first digit after a wrong code would already give "must have 6 digits".
    reValidateMode: 'onSubmit',
  });
  const { control, handleSubmit, formState, setValue, clearErrors, setFocus } = form;

  const submit = async (values) => {
    setNotice(null);
    const result = await dispatch(verifyEmail(values));
    // When it works, OnboardingRoute leads to the next step.
    if (verifyEmail.fulfilled.match(result)) return;
    if (result.payload.fields) setValue('code', '');
    const message = applyServerErrors(result.payload, form);
    if (message) setNotice({ tone: 'error', message });
  };

  const resend = async () => {
    setNotice(null);
    setIsResending(true);
    const result = await dispatch(resendCode());
    setIsResending(false);
    if (resendCode.rejected.match(result)) {
      setNotice({ tone: 'error', message: result.payload.message });
      return;
    }
    setNotice({ tone: 'success', message: authMessages.codeSent });
    setValue('code', '');
    clearErrors('code');
    setFocus('code');
  };

  return (
    <AuthLayout
      brandDescription="Create your account and access a connected workspace for all your business needs with unified security, billing, and team controls."
      corner={<LogoutButton />}
    >
      <div className="flex flex-col font-ui">
        <h1 className="text-3xl font-bold tracking-tight">Verify Your Email</h1>
        <p className="mt-[7px] max-w-[464px] text-sm leading-relaxed text-hint">
          We&apos;ve sent a 6-digit verification code to your registered email address. Enter the
          code below to confirm and activate your workspace.
        </p>
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-line bg-panel p-[15px]">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-control border border-line bg-surface">
            <img src={mailIcon} alt="" />
          </span>
          <p className="flex min-w-0 flex-col gap-0.5">
            <span className="text-micro leading-normal font-medium tracking-wider text-hint uppercase">
              Sent to
            </span>
            <span className="text-sm font-semibold wrap-anywhere text-ink">{email}</span>
          </p>
          <Link
            to={ROUTE_PATHS.changeEmail}
            className="ml-auto shrink-0 rounded-sm text-caption font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Change
          </Link>
        </div>
        {notice && (
          <div className="mt-5">
            <Alert tone={notice.tone}>{notice.message}</Alert>
          </div>
        )}
        <form
          className="mt-8 flex max-w-[464px] flex-col gap-8"
          noValidate
          onSubmit={handleSubmit(submit)}
        >
          <FormLook value="code">
            <FormCode
              name="code"
              control={control}
              label="Enter 6-digit verification code"
              autoFocus
            />
          </FormLook>
          <ResendCode
            key={resendAt}
            resendAt={resendAt}
            isLoading={isResending}
            onResend={resend}
          />
          <Button type="submit" size="tall" endIcon={arrowIcon} isLoading={formState.isSubmitting}>
            Verify &amp; Continue
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}
