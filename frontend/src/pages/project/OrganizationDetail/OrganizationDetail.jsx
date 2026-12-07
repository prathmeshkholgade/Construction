import { PERMISSIONS } from '@construction/shared';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useParams } from 'react-router';
import { BackTitle } from '../../../components/project/BackTitle.jsx';
import {
  AddMemberDialog,
  EditMemberDialog,
  MemberStatusDialog,
} from '../../../components/project/MemberDialogs.jsx';
import {
  PartnerLoading,
  PartnerLoadProblem,
} from '../../../components/project/PartnerLoadStatus.jsx';
import { PartnerStatusDialog } from '../../../components/project/PartnerStatusDialog.jsx';
import { projectPath } from '../../../constants/routePaths.js';
import { useOpenProject } from '../../../hooks/useOpenProject.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { loadPartner } from '../../../slices/projectSlice.js';
import { MembersTable } from './MembersTable.jsx';
import { OrganizationHeader } from './OrganizationHeader.jsx';
import { OrganizationInformation } from './OrganizationInformation.jsx';

/**
 * Organization Detail (/projects/:projectId/organizations/:partnerId, Figma 2019:35008): the
 * partner on this project, its primary contact and its members. With partners.manage it can be
 * edited, and deactivated or activated on this project after confirming.
 */
export function OrganizationDetail() {
  const { project } = useOpenProject();
  const { partnerId } = useParams();
  const dispatch = useDispatch();
  const canManage = usePermission(PERMISSIONS.partnersManage);
  const projectId = String(project.id);
  const [state, setState] = useState({ partner: null, error: null });
  // null, 'partnerStatus', 'addMember', { edit: member } or { toggle: member }.
  const [dialog, setDialog] = useState(null);

  const load = useCallback(async () => {
    setState({ partner: null, error: null });
    const result = await dispatch(loadPartner({ projectId, partnerId }));
    if (loadPartner.fulfilled.match(result)) setState({ partner: result.payload, error: null });
    else setState({ partner: null, error: result.payload });
  }, [dispatch, projectId, partnerId]);

  useEffect(() => {
    load();
  }, [load]);

  // After a member change: loads the partner again (order, counts, primary), keeping the page.
  const reload = async () => {
    setDialog(null);
    const result = await dispatch(loadPartner({ projectId, partnerId }));
    if (loadPartner.fulfilled.match(result)) setState({ partner: result.payload, error: null });
  };

  const { partner, error } = state;
  let content = <PartnerLoading />;
  if (error) content = <PartnerLoadProblem projectId={projectId} error={error} onRetry={load} />;
  else if (partner) {
    content = (
      <>
        <OrganizationHeader
          projectId={projectId}
          partner={partner}
          canManage={canManage}
          onToggleStatus={() => setDialog('partnerStatus')}
        />
        <OrganizationInformation partner={partner} />
        <MembersTable
          members={partner.members}
          canManage={canManage}
          canAdd={partner.status !== 'inactive'}
          onAdd={() => setDialog('addMember')}
          onEdit={(member) => setDialog({ edit: member })}
          onToggleStatus={(member) => setDialog({ toggle: member })}
        />
        {dialog === 'partnerStatus' && (
          <PartnerStatusDialog
            projectId={projectId}
            partner={partner}
            onChanged={(row) => {
              setDialog(null);
              setState({ partner: { ...partner, status: row.status }, error: null });
            }}
            onCancel={() => setDialog(null)}
          />
        )}
        {dialog === 'addMember' && (
          <AddMemberDialog
            projectId={projectId}
            partnerId={partnerId}
            onAdded={reload}
            onCancel={() => setDialog(null)}
          />
        )}
        {dialog?.edit && (
          <EditMemberDialog
            projectId={projectId}
            partnerId={partnerId}
            partnerName={partner.name}
            member={dialog.edit}
            onSaved={reload}
            onCancel={() => setDialog(null)}
          />
        )}
        {dialog?.toggle && (
          <MemberStatusDialog
            projectId={projectId}
            partnerId={partnerId}
            member={dialog.toggle}
            onChanged={reload}
            onCancel={() => setDialog(null)}
          />
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-4 sm:px-1">
      <BackTitle
        title="Organization Detail"
        backTo={projectPath(projectId)}
        backLabel="Back to project"
      />
      {content}
    </div>
  );
}
