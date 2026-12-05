import { signUpSchema } from '@construction/shared';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import arrowIcon from '../../../assets/icons/arrow-right-large.svg';
import mailIcon from '../../../assets/icons/mail.svg';
import phoneIcon from '../../../assets/icons/phone.svg';
import userIcon from '../../../assets/icons/user.svg';
import { AuthFooter } from '../../../components/auth/AuthFooter.jsx';
import { SocialSignIn } from '../../../components/auth/SocialSignIn.jsx';
import { FormInput, FormPassword, FormPhone } from '../../../components/form/index.js';
import { AuthLayout } from '../../../components/layout/AuthLayout.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { signUp } from '../../../slices/authSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';

export function SignUp() {
  const dispatch = useDispatch();
  const [formError, setFormError] = useState(null);
  const form = useAppForm({
    schema: signUpSchema,
    defaultValues: {
      fullName: '',
      email: '',
      phoneCountry: 'IN',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
    },
  });
  const { control, handleSubmit, formState } = form;

  const submit = async (values) => {
    setFormError(null);
    const result = await dispatch(signUp(values));
    // When it works, GuestRoute leads to the verify email page.
    if (signUp.rejected.match(result)) setFormError(applyServerErrors(result.payload, form));
  };

  return (
    <AuthLayout brandDescription="Create your account and access a connected workspace for all your business needs with unified security, billing, and team controls.">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Create Your Account</h1>
        <p className="text-body text-text-muted">
          Get started with your central business workspace in less than a minute.
        </p>
      </div>
      {formError && <Alert>{formError}</Alert>}
      <form className="flex flex-col gap-5 pt-1" noValidate onSubmit={handleSubmit(submit)}>
        <FormInput
          name="fullName"
          control={control}
          label="Full name"
          icon={userIcon}
          autoComplete="name"
          placeholder="Enter your full name"
        />
        <FormInput
          name="email"
          control={control}
          label="Work email"
          icon={mailIcon}
          type="email"
          autoComplete="username"
          placeholder="name@company.com"
        />
        <FormPhone
          countryName="phoneCountry"
          numberName="phoneNumber"
          control={control}
          label="Phone number"
          icon={phoneIcon}
          placeholder="e.g. 98765 43210"
        />
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <FormPassword
            name="password"
            control={control}
            label="Password"
            autoComplete="new-password"
            deps={['confirmPassword']}
          />
          <FormPassword
            name="confirmPassword"
            control={control}
            label="Confirm password"
            autoComplete="new-password"
          />
        </div>
        <Button type="submit" size="large" endIcon={arrowIcon} isLoading={formState.isSubmitting}>
          Sign Up
        </Button>
      </form>
      <SocialSignIn />
      <AuthFooter question="Already have an account?" linkText="Sign In" to={ROUTE_PATHS.login} />
    </AuthLayout>
  );
}
