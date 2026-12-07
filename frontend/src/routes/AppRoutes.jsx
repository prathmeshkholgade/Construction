import { ONBOARDING_STEPS } from '@construction/shared';
import { Route, Routes } from 'react-router';
import { MainLayout } from '../components/layout/MainLayout.jsx';
import { SignedInLayout } from '../components/layout/SignedInLayout.jsx';
import { ROUTE_PATHS } from '../constants/routePaths.js';
import { ChangeEmail } from '../pages/auth/ChangeEmail/ChangeEmail.jsx';
import { CreateOrganization } from '../pages/auth/CreateOrganization/CreateOrganization.jsx';
import { ForgotPassword } from '../pages/auth/ForgotPassword/ForgotPassword.jsx';
import { OrganizationReady } from '../pages/auth/OrganizationReady/OrganizationReady.jsx';
import { CreateProject } from '../pages/auth/CreateProject/CreateProject.jsx';
import { Dashboard } from '../pages/auth/Dashboard/Dashboard.jsx';
import { SelectProject } from '../pages/auth/SelectProject/SelectProject.jsx';
import { Login } from '../pages/auth/Login/Login.jsx';
import { ResetPassword } from '../pages/auth/ResetPassword/ResetPassword.jsx';
import { ResetSuccess } from '../pages/auth/ResetPassword/ResetSuccess.jsx';
import { SignUp } from '../pages/auth/SignUp/SignUp.jsx';
import { VerifyEmail } from '../pages/auth/VerifyEmail/VerifyEmail.jsx';
import { Home } from '../pages/Home/Home.jsx';
import { NotFound } from '../pages/NotFound/NotFound.jsx';
import { Profile } from '../pages/auth/Profile/Profile.jsx';
import { AddOrganization } from '../pages/project/AddOrganization/AddOrganization.jsx';
import { EditProject } from '../pages/project/EditProject/EditProject.jsx';
import { EditOrganization } from '../pages/project/EditOrganization/EditOrganization.jsx';
import { OrganizationDetail } from '../pages/project/OrganizationDetail/OrganizationDetail.jsx';
import { ProjectDetail } from '../pages/project/ProjectDetail/ProjectDetail.jsx';
import { StructureEditorPage } from '../pages/project-structure/StructureEditorPage/StructureEditorPage.jsx';
import { StructurePage } from '../pages/project-structure/StructurePage/StructurePage.jsx';
import { GuestRoute } from './GuestRoute.jsx';
import { OnboardingRoute } from './OnboardingRoute.jsx';
import { ProjectRoute } from './ProjectRoute.jsx';
import { ProtectedRoute } from './ProtectedRoute.jsx';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path={ROUTE_PATHS.login} element={<Login />} />
        <Route path={ROUTE_PATHS.signUp} element={<SignUp />} />
        <Route path={ROUTE_PATHS.forgotPassword} element={<ForgotPassword />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<OnboardingRoute step={ONBOARDING_STEPS.verifyEmail} />}>
          <Route path={ROUTE_PATHS.verifyEmail} element={<VerifyEmail />} />
          <Route path={ROUTE_PATHS.changeEmail} element={<ChangeEmail />} />
        </Route>
        <Route element={<SignedInLayout />}>
          <Route element={<OnboardingRoute step={ONBOARDING_STEPS.profile} />}>
            <Route path={ROUTE_PATHS.profile} element={<Profile />} />
          </Route>
          <Route
            element={
              <OnboardingRoute
                step={ONBOARDING_STEPS.organization}
                donePath={ROUTE_PATHS.organizationReady}
              />
            }
          >
            <Route path={ROUTE_PATHS.organization} element={<CreateOrganization />} />
          </Route>
          <Route path={ROUTE_PATHS.organizationReady} element={<OrganizationReady />} />
          <Route path={ROUTE_PATHS.projects} element={<SelectProject />} />
          <Route path={ROUTE_PATHS.createProject} element={<CreateProject />} />
        </Route>
        {/* The pages of one open project: the app layout with the sidebar and top bar. */}
        <Route path={ROUTE_PATHS.project} element={<ProjectRoute />}>
          <Route path={ROUTE_PATHS.dashboard} element={<Dashboard />} />
          <Route index element={<ProjectDetail />} />
          <Route path={ROUTE_PATHS.editProject} element={<EditProject />} />
          <Route path={ROUTE_PATHS.newPartner} element={<AddOrganization />} />
          <Route path={ROUTE_PATHS.partner} element={<OrganizationDetail />} />
          <Route path={ROUTE_PATHS.editPartner} element={<EditOrganization />} />
          <Route path={ROUTE_PATHS.projectStructure} element={<StructurePage />} />
          <Route path={ROUTE_PATHS.projectStructureEdit} element={<StructureEditorPage />} />
        </Route>
      </Route>
      {/* For anyone: the link in the email may be opened while someone is logged in. */}
      <Route path={ROUTE_PATHS.resetPassword} element={<ResetPassword />} />
      <Route path={ROUTE_PATHS.resetSuccess} element={<ResetSuccess />} />
      <Route element={<MainLayout />}>
        <Route path={ROUTE_PATHS.home} element={<Home />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
