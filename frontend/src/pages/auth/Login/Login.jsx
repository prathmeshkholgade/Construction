import { authMessages, loginSchema } from '@construction/shared';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router';
import arrowIcon from '../../../assets/icons/arrow-right-large.svg';
import mailIcon from '../../../assets/icons/mail.svg';
import { AuthFooter } from '../../../components/auth/AuthFooter.jsx';
import { SocialSignIn } from '../../../components/auth/SocialSignIn.jsx';
import { FormCheckbox, FormInput, FormPassword } from '../../../components/form/index.js';
import { AuthLayout } from '../../../components/layout/AuthLayout.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { login, selectExit } from '../../../slices/authSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';

export function Login() {
  const dispatch = useDispatch();
  const exit = useSelector(selectExit);
  const [formError, setFormError] = useState(exit === 'ended' ? authMessages.sessionEnded : null);
  const form = useAppForm({
    schema: loginSchema,
    defaultValues: { email: '', password: '', rememberDevice: false },
  });
  const { control, handleSubmit, formState } = form;

  const submit = async (values) => {
    setFormError(null);
    const result = await dispatch(login(values));
    // When it works, GuestRoute leads to the page where this user continues.
    if (login.rejected.match(result)) setFormError(applyServerErrors(result.payload, form));
  };

  return (
    <AuthLayout brandDescription="Access your connected business applications through one secure workspace.">
      <div className="flex flex-col gap-1">
        <h1 className="text-title font-bold">Welcome Back</h1>
        <p className="text-body text-text-muted">Sign in to access your business workspace.</p>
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
        />
        <FormPassword
          name="password"
          control={control}
          label="Password"
          autoComplete="current-password"
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1">
          <FormCheckbox name="rememberDevice" control={control} label="Remember this device" />
          <Link
            className="rounded-sm text-action font-semibold text-primary-strong outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
            to={ROUTE_PATHS.forgotPassword}
          >
            Forgot Password?
          </Link>
        </div>
        <Button type="submit" size="large" endIcon={arrowIcon} isLoading={formState.isSubmitting}>
          Sign In
        </Button>
      </form>
      <SocialSignIn />
      <AuthFooter question="Don't have an account?" linkText="Sign Up" to={ROUTE_PATHS.signUp} />
    </AuthLayout>
  );
}
