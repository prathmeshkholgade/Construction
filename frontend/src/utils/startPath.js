import { ONBOARDING_STEPS } from '@construction/shared';
import { ROUTE_PATHS } from '../constants/routePaths.js';

const STEP_PATHS = {
  [ONBOARDING_STEPS.verifyEmail]: ROUTE_PATHS.verifyEmail,
  [ONBOARDING_STEPS.profile]: ROUTE_PATHS.profile,
  [ONBOARDING_STEPS.organization]: ROUTE_PATHS.organization,
};

// One slash: a browser reads "//example.com" as another website.
const isInsideApp = (path) => typeof path === 'string' && /^\/(?![/\\])/.test(path);

/**
 * Where a logged-in user goes: the first unfinished onboarding step, else the page they came for,
 * else the project list.
 */
export function startPath(nextStep, requestedPath) {
  if (STEP_PATHS[nextStep]) return STEP_PATHS[nextStep];
  return isInsideApp(requestedPath) ? requestedPath : ROUTE_PATHS.projects;
}
