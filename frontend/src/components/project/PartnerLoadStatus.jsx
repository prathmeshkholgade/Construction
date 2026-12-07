import { ERROR_CODES } from '@construction/shared';
import { projectPath } from '../../constants/routePaths.js';
import { Button } from '../ui/Button.jsx';
import { LoadFailed } from '../ui/LoadFailed.jsx';

/** While a partner loads: placeholders in the shape of Organization Detail. */
export function PartnerLoading() {
  return (
    <div className="flex flex-col gap-6" role="status">
      <span className="sr-only">Loading organization…</span>
      <div className="h-[68px] animate-pulse rounded-card bg-surface motion-reduce:animate-none" />
      <div className="h-[290px] animate-pulse rounded-card bg-surface motion-reduce:animate-none" />
      <div className="h-[240px] animate-pulse rounded-card bg-surface motion-reduce:animate-none" />
    </div>
  );
}

/**
 * Why a partner did not load. Not found (also another organization's partner, or one not on this
 * project, or an id that is not a number) offers "Back to project"; other errors "Try again".
 */
export function PartnerLoadProblem({ projectId, error, onRetry }) {
  const { NOT_FOUND, VALIDATION_ERROR } = ERROR_CODES;
  if (error.code === NOT_FOUND.code || error.code === VALIDATION_ERROR.code) {
    return (
      <section className="flex flex-col items-center gap-4 rounded-card bg-surface px-4 py-10 text-center shadow-control">
        <h2 className="text-2xl leading-10 font-semibold tracking-[-0.8px] text-primary-strong">
          Organization not found
        </h2>
        <p className="text-body text-text-muted" role="alert">
          {NOT_FOUND.message}
        </p>
        <Button variant="secondary" size="small" to={projectPath(projectId)}>
          Back to project
        </Button>
      </section>
    );
  }
  return <LoadFailed message={error.message} onRetry={onRetry} />;
}
