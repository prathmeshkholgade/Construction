import { ERROR_CODES, resetPasswordSchema } from '@construction/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import arrowIcon from '../../../assets/icons/arrow-right-large.svg';
import { FormPassword } from '../../../components/form/index.js';
import { AuthLayout } from '../../../components/layout/AuthLayout.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Spinner } from '../../../components/ui/Spinner.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { checkResetLink, resetPassword } from '../../../slices/authSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';
import { BackToSignIn } from '../ForgotPassword/BackToSignIn.jsx';
import { RESET_BRAND_DESCRIPTION } from '../ForgotPassword/brandDescription.js';

const { RESET_LINK_INVALID } = ERROR_CODES;
// A token in a wrong form is a 422 on "token"; an unknown, used or expired one a 400.
const isLinkError = (error) =>
  error.code === RESET_LINK_INVALID.code || Boolean(error.fields?.token);

/**
 * The page of the link in the email. It reads the token from the address once and moves it into
 * the history state, so it leaves the address bar but survives a reload.
 */
export function ResetPassword() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? state?.token ?? null;
  const [link, setLink] = useState(token ? { status: 'checking' } : { status: 'invalid' });
  const checkedToken = useRef(null);

  useEffect(() => {
    if (searchParams.has('token')) navigate(pathname, { replace: true, state: { token } });
  }, [searchParams, navigate, pathname, token]);

  const check = useCallback(async () => {
    setLink({ status: 'checking' });
    const result = await dispatch(checkResetLink({ token }));
    if (checkResetLink.fulfilled.match(result)) setLink({ status: 'valid' });
    else if (isLinkError(result.payload)) setLink({ status: 'invalid' });
    else setLink({ status: 'failed', message: result.payload.message });
  }, [dispatch, token]);

  useEffect(() => {
    // Once per token, also when React runs effects twice in development.
    if (!token || checkedToken.current === token) return;
    checkedToken.current = token;
    check();
  }, [token, check]);

  return (
    <AuthLayout brandDescription={RESET_BRAND_DESCRIPTION}>
      {link.status === 'checking' && (
        <p
          className="flex items-center justify-center gap-2 text-body text-text-muted"
          role="status"
        >
          <Spinner />
          Checking your link…
        </p>
      )}
      {link.status === 'failed' && (
        <>
          <Alert>{link.message}</Alert>
          <Button size="large" onClick={check}>
            Try Again
          </Button>
        </>
      )}
      {link.status === 'invalid' && <LinkInvalid />}
      {link.status === 'valid' && (
        <NewPasswordForm token={token} onLinkInvalid={() => setLink({ status: 'invalid' })} />
      )}
    </AuthLayout>
  );
}

function LinkInvalid() {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-title font-bold">Link Not Valid</h1>
        <p className="text-body text-text-muted">{RESET_LINK_INVALID.message}</p>
      </div>
      <Button size="large" to={ROUTE_PATHS.forgotPassword}>
        Request a New Link
      </Button>
      <BackToSignIn />
    </>
  );
}

function NewPasswordForm({ token, onLinkInvalid }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [formError, setFormError] = useState(null);
  const form = useAppForm({
    schema: resetPasswordSchema,
    defaultValues: { token, password: '', confirmPassword: '' },
  });
  const { control, handleSubmit, formState } = form;

  const submit = async (values) => {
    setFormError(null);
    const result = await dispatch(resetPassword(values));
    if (resetPassword.fulfilled.match(result)) {
      navigate(ROUTE_PATHS.resetSuccess, { replace: true });
    } else if (isLinkError(result.payload)) {
      onLinkInvalid();
    } else {
      setFormError(applyServerErrors(result.payload, form));
    }
  };

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-title font-bold">Set a New Password</h1>
        <p className="text-body text-text-muted">
          Choose a password with at least 8 characters, including a letter and a number. You will be
          signed out on every device.
        </p>
      </div>
      {formError && <Alert>{formError}</Alert>}
      <form className="flex flex-col gap-5 pt-1" noValidate onSubmit={handleSubmit(submit)}>
        <FormPassword
          name="password"
          control={control}
          label="New password"
          autoComplete="new-password"
          deps={['confirmPassword']}
        />
        <FormPassword
          name="confirmPassword"
          control={control}
          label="Confirm password"
          autoComplete="new-password"
        />
        <Button type="submit" size="large" endIcon={arrowIcon} isLoading={formState.isSubmitting}>
          Reset Password
        </Button>
      </form>
      <BackToSignIn />
    </>
  );
}
