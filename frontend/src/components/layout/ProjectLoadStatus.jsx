import { ERROR_CODES } from '@construction/shared';
import { ROUTE_PATHS } from '../../constants/routePaths.js';
import { Button } from '../ui/Button.jsx';
import { LoadFailed } from '../ui/LoadFailed.jsx';

const { FORBIDDEN, NOT_FOUND, VALIDATION_ERROR } = ERROR_CODES;

/** While the open project loads: placeholders in the shape of the dashboard. */
export function ProjectLoading() {
  return (
    <div className="flex flex-col gap-6" role="status">
      <span className="sr-only">Loading project…</span>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((key) => (
          <div
            key={key}
            className="h-[98px] animate-pulse rounded-xl bg-surface motion-reduce:animate-none"
          />
        ))}
      </div>
      <div className="h-[333px] animate-pulse rounded-card bg-surface motion-reduce:animate-none" />
    </div>
  );
}

/** A project that cannot be opened: trying again would give the same answer. */
function CannotOpen({ title, message }) {
  return (
    <section className="flex flex-col items-center gap-4 rounded-card bg-surface px-4 py-10 text-center shadow-control">
      <h1 className="text-2xl leading-10 font-semibold tracking-[-0.8px] text-primary-strong">
        {title}
      </h1>
      <p className="text-body text-text-muted" role="alert">
        {message}
      </p>
      <Button variant="secondary" size="small" to={ROUTE_PATHS.projects}>
        Back to projects
      </Button>
    </section>
  );
}

/** Why the open project did not load, with "Try again" when trying again can help. */
export function ProjectLoadProblem({ error, onRetry }) {
  // Another organization's project and a missing one give the same page (module spec).
  if (error.code === NOT_FOUND.code) {
    return <CannotOpen title="Project not found" message={error.message} />;
  }
  // An ID that is not a number: the shared message of the API.
  if (error.code === VALIDATION_ERROR.code && error.fields) {
    return (
      <CannotOpen
        title="Project not found"
        message={Object.values(error.fields).flat().join(' ')}
      />
    );
  }
  if (error.code === FORBIDDEN.code) {
    return <CannotOpen title="No access" message={error.message} />;
  }
  return <LoadFailed message={error.message} onRetry={onRetry} />;
}
