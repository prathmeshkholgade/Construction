import { ERROR_CODES } from '@construction/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';
import collapseIcon from '../../../assets/icons/sidebar-collapse.svg';
import { Button } from '../../../components/ui/Button.jsx';
import { LoadFailed } from '../../../components/ui/LoadFailed.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { useImageUrl } from '../../../hooks/useImageUrl.js';
import { loadProject, selectUser } from '../../../slices/authSlice.js';
import { DashboardHeader } from './DashboardHeader.jsx';
import { ExampleContent } from './ExampleContent.jsx';
import { Sidebar } from './Sidebar.jsx';

const { FORBIDDEN, NOT_FOUND, VALIDATION_ERROR } = ERROR_CODES;

function Loading() {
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

function Problem({ error, onRetry }) {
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

/**
 * The menu of small screens: a modal dialog, so the focus stays inside and Escape closes it.
 * A dialog opened from inside it (log out) handles its own Escape.
 */
function SidebarDrawer({ onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const onKeyDown = (event) => {
    if (event.key === 'Escape' && event.target.closest('dialog') === ref.current) {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <dialog
      ref={ref}
      className="m-0 h-dvh max-h-none w-[249px] max-w-[calc(100%-3rem)] bg-transparent p-2 backdrop:bg-text/40 lg:hidden"
      aria-label="Menu"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={onKeyDown}
      onClick={(event) => {
        if (event.target === ref.current) onClose(); // a click on the backdrop
      }}
    >
      <div className="relative h-full">
        {children}
        <button
          type="button"
          className="absolute top-[22px] right-2 flex size-[26px] cursor-pointer items-center justify-center rounded-[7px] bg-control-soft shadow-[0_0_4px_0_rgb(0_0_0/0.08)] outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Close menu"
          onClick={onClose}
        >
          <img src={collapseIcon} alt="" />
        </button>
      </div>
    </dialog>
  );
}

/**
 * The dashboard of one project (/projects/:projectId/dashboard). The project, the user and log out
 * are real; the rest is example content until the dashboard module is built.
 */
export function Dashboard() {
  const { projectId } = useParams();
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const role = useSelector((state) => state.auth.organization?.role ?? '');
  const photoUrl = useImageUrl(user.photoPath);
  const [state, setState] = useState({ project: null, error: null });
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  const load = useCallback(async () => {
    setState({ project: null, error: null });
    const result = await dispatch(loadProject(projectId));
    if (loadProject.fulfilled.match(result)) setState({ project: result.payload, error: null });
    else setState({ project: null, error: result.payload });
  }, [dispatch, projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  // Back to the menu button once the menu is gone: while it is open the rest of the page is inert.
  const wasMenuOpen = useRef(false);
  useEffect(() => {
    if (isMenuOpen) wasMenuOpen.current = true;
    else if (wasMenuOpen.current) {
      wasMenuOpen.current = false;
      menuButtonRef.current?.focus();
    }
  }, [isMenuOpen]);

  const { project, error } = state;
  let content = <Loading />;
  if (error) content = <Problem error={error} onRetry={load} />;
  else if (project) content = <ExampleContent />;

  const sidebar = (onNavigate) => (
    <Sidebar
      projectId={projectId}
      user={user}
      role={role}
      photoUrl={photoUrl}
      onNavigate={onNavigate}
    />
  );

  return (
    <div className="flex min-h-dvh gap-4 bg-page p-2 lg:pr-[15px]">
      <aside className="sticky top-2 hidden h-[calc(100dvh-16px)] w-[233px] shrink-0 lg:flex">
        {sidebar()}
      </aside>
      {isMenuOpen && <SidebarDrawer onClose={closeMenu}>{sidebar(closeMenu)}</SidebarDrawer>}
      <div className="flex min-w-0 flex-1 flex-col gap-[9px]">
        <DashboardHeader
          project={project}
          user={user}
          role={role}
          photoUrl={photoUrl}
          menuButtonRef={menuButtonRef}
          onOpenMenu={() => setIsMenuOpen(true)}
        />
        <main className="px-0 py-2.5 sm:px-1.5">{content}</main>
      </div>
    </div>
  );
}
