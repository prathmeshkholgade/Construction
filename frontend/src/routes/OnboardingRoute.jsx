import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router';
import { selectNextStep } from '../slices/authSlice.js';
import { startPath } from '../utils/startPath.js';

/** The page of one onboarding step, only while it is the next one. Finishing it leads to the next. */
export function OnboardingRoute({ step }) {
  const nextStep = useSelector(selectNextStep);
  return nextStep === step ? <Outlet /> : <Navigate to={startPath(nextStep)} replace />;
}
