import { PERMISSIONS } from '@construction/shared';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ChooseOrganizationDialog } from '../../../components/project/ChooseOrganizationDialog.jsx';
import {
  DeleteMilestoneDialog,
  MilestoneDialog,
} from '../../../components/project/MilestoneDialogs.jsx';
import { PartnerStatusDialog } from '../../../components/project/PartnerStatusDialog.jsx';
import { useOpenProject } from '../../../hooks/useOpenProject.js';
import { usePermission } from '../../../hooks/usePermission.js';
import {
  loadMilestones,
  loadPartners,
  selectMilestones,
  selectPartners,
} from '../../../slices/projectSlice.js';
import { MilestonesTable } from './MilestonesTable.jsx';
import { OrganizationsTable } from './OrganizationsTable.jsx';
import { ProjectHeader } from './ProjectHeader.jsx';
import { ProjectInformation } from './ProjectInformation.jsx';

/**
 * The project page (/projects/:projectId), inside ProjectRoute: the project is already loaded.
 * Its partners and milestones load here, each table with its own loading and error state.
 * Buttons without their permission are hidden; the API checks every request again.
 */
export function ProjectDetail() {
  const { project } = useOpenProject();
  const dispatch = useDispatch();
  const partners = useSelector(selectPartners);
  const milestones = useSelector(selectMilestones);
  const canEdit = usePermission(PERMISSIONS.projectsEdit);
  const canManagePartners = usePermission(PERMISSIONS.partnersManage);
  const canManageMilestones = usePermission(PERMISSIONS.milestonesManage);
  // The dialog open over the page: 'chooseOrganization', { partner } to deactivate or activate a
  // partner, 'addMilestone', { editMilestone } or { deleteMilestone }.
  const [dialog, setDialog] = useState(null);

  const projectId = String(project.id);
  const reloadPartners = useCallback(
    () => dispatch(loadPartners(projectId)),
    [dispatch, projectId],
  );
  const reloadMilestones = useCallback(
    () => dispatch(loadMilestones(projectId)),
    [dispatch, projectId],
  );
  useEffect(() => {
    reloadPartners();
    reloadMilestones();
  }, [reloadPartners, reloadMilestones]);

  const afterMilestoneChange = () => {
    setDialog(null);
    reloadMilestones();
  };

  const current = (list) =>
    list.projectId === projectId ? list : { ...list, status: 'loading', items: [] };

  return (
    <div className="flex flex-col gap-6 pb-4 sm:px-1">
      <ProjectHeader project={project} canEdit={canEdit} />
      <ProjectInformation project={project} />
      <OrganizationsTable
        projectId={projectId}
        list={current(partners)}
        canManage={canManagePartners}
        onAdd={() => setDialog('chooseOrganization')}
        onToggleStatus={(partner) => setDialog({ partner })}
        onRetry={reloadPartners}
      />
      <MilestonesTable
        list={current(milestones)}
        canManage={canManageMilestones}
        onAdd={() => setDialog('addMilestone')}
        onEdit={(milestone) => setDialog({ editMilestone: milestone })}
        onDelete={(milestone) => setDialog({ deleteMilestone: milestone })}
        onRetry={reloadMilestones}
      />
      {dialog === 'chooseOrganization' && (
        <ChooseOrganizationDialog
          projectId={projectId}
          onAdded={() => {
            setDialog(null);
            reloadPartners();
          }}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog?.partner && (
        <PartnerStatusDialog
          projectId={projectId}
          partner={dialog.partner}
          onChanged={() => {
            setDialog(null);
            reloadPartners();
          }}
          onCancel={() => setDialog(null)}
        />
      )}
      {(dialog === 'addMilestone' || dialog?.editMilestone) && (
        <MilestoneDialog
          projectId={projectId}
          milestone={dialog?.editMilestone}
          onSaved={afterMilestoneChange}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog?.deleteMilestone && (
        <DeleteMilestoneDialog
          projectId={projectId}
          milestone={dialog.deleteMilestone}
          onDeleted={afterMilestoneChange}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  );
}
