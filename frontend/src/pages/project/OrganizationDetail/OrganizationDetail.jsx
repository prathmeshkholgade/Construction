import { PERMISSIONS } from '@construction/shared';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useParams } from 'react-router';
import { BackTitle } from '../../../components/project/BackTitle.jsx';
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
  const [isConfirming, setIsConfirming] = useState(false);

  const load = useCallback(async () => {
    setState({ partner: null, error: null });
    const result = await dispatch(loadPartner({ projectId, partnerId }));
    if (loadPartner.fulfilled.match(result)) setState({ partner: result.payload, error: null });
    else setState({ partner: null, error: result.payload });
  }, [dispatch, projectId, partnerId]);

  useEffect(() => {
    load();
  }, [load]);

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
          onToggleStatus={() => setIsConfirming(true)}
        />
        <OrganizationInformation partner={partner} />
        <MembersTable members={partner.members} />
        {isConfirming && (
          <PartnerStatusDialog
            projectId={projectId}
            partner={partner}
            onChanged={(row) => {
              setIsConfirming(false);
              setState({ partner: { ...partner, status: row.status }, error: null });
            }}
            onCancel={() => setIsConfirming(false)}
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
