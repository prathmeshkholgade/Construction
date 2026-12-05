import { ERROR_CODES, PERMISSIONS } from '@construction/shared';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router';
import plusIcon from '../../../assets/icons/plus.svg';
import { Button } from '../../../components/ui/Button.jsx';
import { LoadFailed } from '../../../components/ui/LoadFailed.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { listProjects, selectHasPermission } from '../../../slices/authSlice.js';
import { ProjectCard } from './ProjectCard.jsx';

/** A 422 names the query value that is not allowed: show its shared message. */
const messageOf = (error) =>
  error.code === ERROR_CODES.VALIDATION_ERROR.code && error.fields
    ? Object.values(error.fields).flat().join(' ')
    : error.message;

function Loading() {
  return (
    <div className="flex flex-col gap-3" role="status">
      <span className="sr-only">Loading projects…</span>
      {[1, 2, 3].map((key) => (
        <div
          key={key}
          className="h-[114px] animate-pulse rounded-[14px] bg-surface motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

function CreateProjectButton() {
  return (
    <Button size="compact" startIcon={plusIcon} to={ROUTE_PATHS.createProject}>
      Create Project
    </Button>
  );
}

function Empty({ canCreate }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[14px] bg-surface px-4 py-10 text-center">
      <h2 className="text-[17px] leading-[22px] font-bold text-text">No projects yet</h2>
      <p className="text-body text-text-muted">
        {canCreate
          ? 'Create the first project of your organization to get started.'
          : 'Projects of your organization will appear here once they are created.'}
      </p>
      {canCreate && <CreateProjectButton />}
    </div>
  );
}

function Paging({ page, pageSize, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1 && page <= 1) return null;
  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Pages">
      <Button
        variant="secondary"
        size="small"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Previous
      </Button>
      <p className="text-action text-text-muted">
        Page {page} of {pages}
      </p>
      <Button
        variant="secondary"
        size="small"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}

/** "Select project": the organization's projects, newest first, 20 per page (?page=N). */
export function SelectProject() {
  const dispatch = useDispatch();
  const canCreate = useSelector(selectHasPermission(PERMISSIONS.projectsCreate));
  const [searchParams, setSearchParams] = useSearchParams();
  const page = searchParams.get('page');
  const pageSize = searchParams.get('pageSize');
  const [state, setState] = useState({ result: null, error: null });

  const load = useCallback(async () => {
    setState({ result: null, error: null });
    // Sent as they are, so the API answers a value that is not allowed with its shared message.
    const query = { ...(page !== null && { page }), ...(pageSize !== null && { pageSize }) };
    const result = await dispatch(listProjects(query));
    if (listProjects.fulfilled.match(result)) setState({ result: result.payload, error: null });
    else setState({ result: null, error: result.payload });
  }, [dispatch, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const openPage = (next) => {
    const params = new URLSearchParams(searchParams);
    if (next <= 1) params.delete('page');
    else params.set('page', String(next));
    setSearchParams(params);
    window.scrollTo({ top: 0 });
  };
  // A page that is not allowed cannot load again: "Try again" opens the first page.
  const retry =
    state.error?.code === ERROR_CODES.VALIDATION_ERROR.code ? () => setSearchParams({}) : load;

  const { result } = state;
  let content = <Loading />;
  if (state.error) content = <LoadFailed message={messageOf(state.error)} onRetry={retry} />;
  else if (result && result.meta.total === 0) content = <Empty canCreate={canCreate} />;
  else if (result) {
    content = (
      <>
        <ul className="flex flex-col gap-3">
          {result.projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </ul>
        <Paging {...result.meta} onPage={openPage} />
      </>
    );
  }

  return (
    <div className="px-4 pt-[26px] pb-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-3">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl leading-10 font-semibold tracking-[-0.8px] text-text-muted">
              Projects
            </h1>
            {result && (
              <span className="flex h-6 items-center rounded-full bg-tint px-2.5 text-caption font-semibold text-primary-strong">
                {result.meta.activeCount} Active{' '}
                {result.meta.activeCount === 1 ? 'Project' : 'Projects'}
              </span>
            )}
          </div>
          {canCreate && <CreateProjectButton />}
        </div>
        {content}
      </div>
    </div>
  );
}
