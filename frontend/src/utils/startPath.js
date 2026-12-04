import { ONBOARDING_STEPS } from '@construction/shared';
import { ROUTE_PATHS } from '../constants/routePaths.js';

const STEP_PATHS = {
  [ONBOARDING_STEPS.verifyEmail]: ROUTE_PATHS.verifyEmail,
  [ONBOARDING_STEPS.profile]: ROUTE_PATHS.profile,
  [ONBOARDING_STEPS.organization]: ROUTE_PATHS.organization,
};

/** Where a logged-in user starts: the first unfinished onboarding step, or the project list. */
export const startPath = (nextStep) => STEP_PATHS[nextStep] ?? ROUTE_PATHS.projects;
