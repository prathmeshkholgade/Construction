import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router';
import { selectNextStep } from '../slices/authSlice.js';
import { canOpenStep, startPath } from '../utils/startPath.js';

/**
 * The page of one onboarding step, while it is the next one (or, for "Back", a step just before
 * it). Finishing it leads to the next.
 */
export function OnboardingRoute({ step }) {
  const nextStep = useSelector(selectNextStep);
  return canOpenStep(step, nextStep) ? <Outlet /> : <Navigate to={startPath(nextStep)} replace />;
}
