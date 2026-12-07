import { PERMISSIONS } from '@construction/shared';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useNavigate } from 'react-router';
import backIcon from '../../../assets/project-structure/back.svg';
import publishIcon from '../../../assets/project-structure/publish.svg';
import { ProjectLoadProblem } from '../../../components/layout/ProjectLoadStatus.jsx';
import { StructureTree } from '../../../components/project-structure/StructureTree.jsx';
import { useStructure } from '../../../components/project-structure/useStructure.js';
import { useStructureActions } from '../../../components/project-structure/useStructureActions.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog.jsx';
import { Spinner } from '../../../components/ui/Spinner.jsx';
import { REQUEST_STATUS } from '../../../constants/requestStatus.js';
import { dashboardPath, projectStructurePath } from '../../../constants/routePaths.js';
import { useOpenProject } from '../../../hooks/useOpenProject.js';
import { selectHasPermission } from '../../../slices/authSlice.js';
import { publishStructure } from '../../../slices/projectStructureSlice.js';

const LINK =
  'flex items-center gap-2 rounded-xs text-primary-strong outline-none focus-visible:ring-2 focus-visible:ring-primary';

/**
 * The structure editor, "Create Project Structure" (Figma 2019:36147 and 2019:36237): the root
 * card, the tree with the row buttons, and the bar with Back, Save as draft and Publish
 * Structure. Every change is saved at once, so leaving saves nothing: while the structure is a
 * draft, ‹, Back and Save as draft go to the Dashboard, and once it is published to the
 * structure page (product owner, 2026-12-07). Publish Structure asks first, then shows the
 * published page with "Structure published."; the API's refusal (no items) stays in the
 * dialog. Only for users who can manage.
 */
export function StructureEditorPage() {
  const { project } = useOpenProject();
  const canManage = useSelector(selectHasPermission(PERMISSIONS.projectStructureManage));
  const view = useStructure(project.id);
  const { structure, status, error, reload } = view;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [publish, setPublish] = useState(null);
  const actions = useStructureActions(project.id, {
    structure,
    onShown: view.open,
  });

  const confirmPublish = async () => {
    setPublish({ isPublishing: true, error: null });
    try {
      await dispatch(publishStructure(project.id)).unwrap();
      navigate(projectStructurePath(project.id), { state: { published: true } });
    } catch (apiError) {
      setPublish({ isPublishing: false, error: apiError.message });
    }
  };

  if (!canManage) return <Navigate to={projectStructurePath(project.id)} replace />;

  const leaveTo =
    structure?.status === 'published'
      ? projectStructurePath(project.id)
      : dashboardPath(project.id);
  const leaveLabel =
    structure?.status === 'published' ? 'Back to the structure' : 'Back to the dashboard';

  let content;
  if (!structure && status === REQUEST_STATUS.failed) {
    content = <ProjectLoadProblem error={error} onRetry={reload} />;
  } else if (!structure) {
    content = (
      <div className="flex justify-center p-12" role="status">
        <Spinner />
        <span className="sr-only">Loading project structure…</span>
      </div>
    );
  } else {
    content = (
      <StructureTree
        structure={structure}
        mode="editor"
        canManage
        expandedIds={view.expandedIds}
        onToggle={view.toggle}
        onAction={actions.onAction}
        onMove={actions.onMove}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 px-0 sm:px-1.25">
      <div className="flex items-center gap-2 pt-1.25 pb-1.25">
        <Link to={leaveTo} className={LINK} aria-label={leaveLabel}>
          <img src={backIcon} alt="" />
        </Link>
        <h2 className="text-back-title font-semibold text-primary-strong">
          Create Project Structure
        </h2>
      </div>

      {actions.moveAlert}
      <section className="rounded-2xl bg-surface p-3 shadow-control" aria-label="Project structure">
        {content}
      </section>
      {actions.dialogs}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-5 py-3">
        <Link to={leaveTo} className={`${LINK} text-back`}>
          <img src={backIcon} alt="" />
          Back
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            to={leaveTo}
            variant="quiet"
            size="dialog"
            className="font-semibold text-text-muted"
          >
            Save as draft
          </Button>
          <Button
            variant="primary"
            size="dialog"
            startIcon={publishIcon}
            className="bg-primary-strong! font-semibold shadow-control"
            disabled={!structure}
            onClick={() => setPublish({ isPublishing: false, error: null })}
          >
            Publish Structure
          </Button>
        </div>
      </div>
      {publish && (
        <ConfirmDialog
          title="Publish the structure?"
          confirmLabel="Publish"
          isLoading={publish.isPublishing}
          error={publish.error}
          onConfirm={confirmPublish}
          onCancel={() => setPublish(null)}
        >
          Everyone who can view this project will see it. You can still change it after publishing.
        </ConfirmDialog>
      )}
    </div>
  );
}
