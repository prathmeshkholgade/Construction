import { PERMISSIONS } from '@construction/shared';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { ProjectLoadProblem } from '../../../components/layout/ProjectLoadStatus.jsx';
import { PublishedStructureCard } from '../../../components/project-structure/PublishedStructureCard.jsx';
import { StructureEmptyState } from '../../../components/project-structure/StructureEmptyState.jsx';
import { StructurePageTitle } from '../../../components/project-structure/StructurePageTitle.jsx';
import { useStructure } from '../../../components/project-structure/useStructure.js';
import { useStructureActions } from '../../../components/project-structure/useStructureActions.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Spinner } from '../../../components/ui/Spinner.jsx';
import { REQUEST_STATUS } from '../../../constants/requestStatus.js';
import { projectStructureEditPath } from '../../../constants/routePaths.js';
import { useOpenProject } from '../../../hooks/useOpenProject.js';
import { selectHasPermission } from '../../../slices/authSlice.js';

/**
 * Project Structure (README, "User workflows"): the published structure, or the empty state.
 * A user who can manage and has a draft with items goes straight to the editor. A user who
 * cannot manage gets a draft without items from the API, so sees the empty state without the
 * create button. Coming from Publish, "Structure published." shows above the structure.
 */
export function StructurePage() {
  const { project } = useOpenProject();
  const canManage = useSelector(selectHasPermission(PERMISSIONS.projectStructureManage));
  const view = useStructure(project.id);
  const { structure, status, error, reload } = view;
  const location = useLocation();
  const navigate = useNavigate();
  // The message stays while the page is open; a reload or a later visit does not show it again.
  const [justPublished] = useState(location.state?.published === true);
  useEffect(() => {
    if (location.state?.published) navigate('.', { replace: true, state: null });
  }, [location.state, navigate]);
  const actions = useStructureActions(project.id, {
    structure,
    onShown: view.open,
  });

  let content;
  if (!structure && status === REQUEST_STATUS.failed) {
    content = <ProjectLoadProblem error={error} onRetry={reload} />;
  } else if (!structure) {
    content = (
      <div
        className="flex justify-center rounded-card bg-surface p-12 shadow-control"
        role="status"
      >
        <Spinner />
        <span className="sr-only">Loading project structure…</span>
      </div>
    );
  } else if (structure.status === 'published') {
    content = (
      <PublishedStructureCard
        structure={structure}
        view={view}
        canManage={canManage}
        onAction={actions.onAction}
        onMove={actions.onMove}
      />
    );
  } else if (canManage && structure.items.length > 0) {
    return <Navigate to={projectStructureEditPath(project.id)} replace />;
  } else {
    content = (
      <StructureEmptyState
        createTo={canManage ? projectStructureEditPath(project.id) : undefined}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 px-0 sm:px-1.25">
      <StructurePageTitle />
      {justPublished && structure?.status === 'published' && (
        <Alert tone="success">Structure published.</Alert>
      )}
      {actions.moveAlert}
      {content}
      {actions.dialogs}
    </div>
  );
}
