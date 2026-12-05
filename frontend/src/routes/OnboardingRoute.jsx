import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router';
import { selectNextStep } from '../slices/authSlice.js';
import { canOpenStep, startPath } from '../utils/startPath.js';

/**
 * The page of one onboarding step, while it is the next one (or, for "Back", a step just before
 * it). Finishing it leads to the next step, or to `donePath` when it was the last one.
 */
export function OnboardingRoute({ step, donePath }) {
  const nextStep = useSelector(selectNextStep);
  if (canOpenStep(step, nextStep)) return <Outlet />;
  return <Navigate to={(!nextStep && donePath) || startPath(nextStep)} replace />;
}
