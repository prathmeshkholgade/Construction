import { ONBOARDING_STEPS } from '@construction/shared';
import { Route, Routes } from 'react-router';
import { MainLayout } from '../components/layout/MainLayout.jsx';
import { SignedInLayout } from '../components/layout/SignedInLayout.jsx';
import { ROUTE_PATHS } from '../constants/routePaths.js';
import { Login } from '../pages/auth/Login/Login.jsx';
import { SignUp } from '../pages/auth/SignUp/SignUp.jsx';
import { VerifyEmail } from '../pages/auth/VerifyEmail/VerifyEmail.jsx';
import { Home } from '../pages/Home/Home.jsx';
import { NotFound } from '../pages/NotFound/NotFound.jsx';
import { Placeholder } from '../pages/Placeholder/Placeholder.jsx';
import { GuestRoute } from './GuestRoute.jsx';
import { OnboardingRoute } from './OnboardingRoute.jsx';
import { ProtectedRoute } from './ProtectedRoute.jsx';

// Each Placeholder is replaced by the ticket that builds the page.
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path={ROUTE_PATHS.login} element={<Login />} />
        <Route path={ROUTE_PATHS.signUp} element={<SignUp />} />
        <Route element={<MainLayout />}>
          <Route
            path={ROUTE_PATHS.forgotPassword}
            element={<Placeholder title="Forgot password" />}
          />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<OnboardingRoute step={ONBOARDING_STEPS.verifyEmail} />}>
          <Route path={ROUTE_PATHS.verifyEmail} element={<VerifyEmail />} />
        </Route>
        <Route element={<SignedInLayout />}>
          <Route
            path={ROUTE_PATHS.profile}
            element={<Placeholder title="Complete your profile" />}
          />
          <Route
            path={ROUTE_PATHS.organization}
            element={<Placeholder title="Create your organization" />}
          />
          <Route path={ROUTE_PATHS.projects} element={<Placeholder title="Projects" />} />
        </Route>
      </Route>
      <Route element={<MainLayout />}>
        <Route path={ROUTE_PATHS.home} element={<Home />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
