import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Outlet, useParams } from 'react-router';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import { ProjectLoading, ProjectLoadProblem } from '../components/layout/ProjectLoadStatus.jsx';
import { loadProject } from '../slices/authSlice.js';

/**
 * The pages of one open project (/projects/:projectId/...). Loads the project once for all of
 * them and shows them in the app layout. A page reads the project with useOpenProject(); while it
 * loads, or when it cannot be opened, the layout shows that instead of the page.
 */
export function ProjectRoute() {
  const { projectId } = useParams();
  const dispatch = useDispatch();
  const [state, setState] = useState({ project: null, error: null });

  const load = useCallback(async () => {
    setState({ project: null, error: null });
    const result = await dispatch(loadProject(projectId));
    if (loadProject.fulfilled.match(result)) setState({ project: result.payload, error: null });
    else setState({ project: null, error: result.payload });
  }, [dispatch, projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const { project, error } = state;
  let content = <ProjectLoading />;
  if (error) content = <ProjectLoadProblem error={error} onRetry={load} />;
  else if (project) content = <Outlet context={{ project, reloadProject: load }} />;

  return (
    <AppLayout projectId={projectId} project={project}>
      {content}
    </AppLayout>
  );
}
