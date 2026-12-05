import arrowIcon from '../../../assets/icons/arrow-right-large.svg';
import { AuthLayout } from '../../../components/layout/AuthLayout.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { RESET_BRAND_DESCRIPTION } from '../ForgotPassword/brandDescription.js';

export function ResetSuccess() {
  return (
    <AuthLayout brandDescription={RESET_BRAND_DESCRIPTION}>
      <div className="flex flex-col gap-1">
        <h1 className="text-title font-bold">Password Changed</h1>
        <p className="text-body text-text-muted">
          Your new password is set, and you have been signed out on every device. Sign in with your
          new password to continue.
        </p>
      </div>
      <Button size="large" endIcon={arrowIcon} to={ROUTE_PATHS.login}>
        Sign In
      </Button>
    </AuthLayout>
  );
}
