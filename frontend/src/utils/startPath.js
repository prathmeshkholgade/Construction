import { ONBOARDING_STEPS } from '@construction/shared';
import { ROUTE_PATHS } from '../constants/routePaths.js';

const STEP_PATHS = {
  [ONBOARDING_STEPS.verifyEmail]: ROUTE_PATHS.verifyEmail,
  [ONBOARDING_STEPS.profile]: ROUTE_PATHS.profile,
  [ONBOARDING_STEPS.organization]: ROUTE_PATHS.organization,
};

/** Finished steps that may still be opened during a step: "Back" on organization (figma.md, answer 5). */
const OPEN_BEFORE = {
  [ONBOARDING_STEPS.organization]: [ONBOARDING_STEPS.profile],
};

/** True when the page of `step` may be shown while `nextStep` is the next step. */
export function canOpenStep(step, nextStep) {
  return step === nextStep || Boolean(OPEN_BEFORE[nextStep]?.includes(step));
}

/** The page paths of the steps that may be opened during `nextStep`, its own first. */
export function openStepPaths(nextStep) {
  if (!STEP_PATHS[nextStep]) return [];
  return [nextStep, ...(OPEN_BEFORE[nextStep] ?? [])].map((step) => STEP_PATHS[step]);
}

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
